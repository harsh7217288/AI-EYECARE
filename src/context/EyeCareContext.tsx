import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, logout } from '../services/authService';
import {
  clearAssessmentDraft,
  EMPTY_ASSESSMENT_DRAFT,
  loadAssessmentDraft,
  loadConsentSettings,
  loadProfile,
  loadScreeningHistory,
  resetDemoSession,
  saveAssessmentDraft,
  saveConsentSettings,
  saveProfile,
  saveScreeningReport,
} from '../services/storageService';
import {
  ConsentSettings,
  ImageSlotKey,
  PatientProfile,
  ScreeningReport,
  SymptomAssessmentDraft,
  UploadedEyeImage,
} from '../types/eyecare';

interface EyeCareContextValue {
  profile: PatientProfile;
  updateProfile: (next: PatientProfile) => void;
  consent: ConsentSettings;
  updateConsent: (next: ConsentSettings) => void;
  history: ScreeningReport[];
  addReport: (report: ScreeningReport) => void;
  getReportById: (id: string) => ScreeningReport | undefined;
  draft: SymptomAssessmentDraft;
  updateDraft: (updater: (prev: SymptomAssessmentDraft) => SymptomAssessmentDraft) => void;
  resetScreeningFlow: () => void;
  uploadedImages: Partial<Record<ImageSlotKey, UploadedEyeImage>>;
  setSlotImage: (slot: ImageSlotKey, image: UploadedEyeImage) => void;
  removeSlotImage: (slot: ImageSlotKey) => void;
  clearImages: () => void;
  signOutDemo: () => void;
}

const EyeCareContext = createContext<EyeCareContextValue | null>(null);

export function EyeCareProvider({ children }: { children: React.ReactNode }) {
  const [profile, setProfile] = useState<PatientProfile>(() => loadProfile());
  const [consent, setConsent] = useState<ConsentSettings>(() => loadConsentSettings());
  const [history, setHistory] = useState<ScreeningReport[]>(() => loadScreeningHistory());
  const [draft, setDraft] = useState<SymptomAssessmentDraft>(() => loadAssessmentDraft());
  // Medical images remain strictly in transient memory unless user changes consent in a future backend phase
  const [uploadedImages, setUploadedImages] = useState<
    Partial<Record<ImageSlotKey, UploadedEyeImage>>
  >({});

  // Mirror real (non-demo) data to the signed-in account. Images are never included.
  useEffect(() => {
    const body = {
      profile: profile.isDemoData ? null : profile,
      reports: history.filter((r) => !r.isDemoData),
    };
    if (body.profile || body.reports.length) {
      void api('/data', 'PUT', body).catch(() => undefined);
    }
  }, [profile, history]);

  const updateProfile = useCallback((next: PatientProfile) => {
    const stamped = { ...next, updatedAt: new Date().toISOString(), isDemoData: false };
    setProfile(stamped);
    saveProfile(stamped);
  }, []);

  const updateConsent = useCallback((next: ConsentSettings) => {
    setConsent(next);
    saveConsentSettings(next);
  }, []);

  const addReport = useCallback((report: ScreeningReport) => {
    const updated = saveScreeningReport(report);
    setHistory(updated);
  }, []);

  const getReportById = useCallback(
    (id: string) => history.find((item) => item.id === id),
    [history]
  );

  const updateDraft = useCallback(
    (updater: (prev: SymptomAssessmentDraft) => SymptomAssessmentDraft) => {
      setDraft((prev) => {
        const next = updater(prev);
        saveAssessmentDraft(next);
        return next;
      });
    },
    []
  );

  const setSlotImage = useCallback((slot: ImageSlotKey, image: UploadedEyeImage) => {
    setUploadedImages((prev) => {
      const existing = prev[slot];
      if (existing?.previewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(existing.previewUrl);
      }
      return { ...prev, [slot]: image };
    });
  }, []);

  const removeSlotImage = useCallback((slot: ImageSlotKey) => {
    setUploadedImages((prev) => {
      const existing = prev[slot];
      if (existing?.previewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(existing.previewUrl);
      }
      const next = { ...prev };
      delete next[slot];
      return next;
    });
  }, []);

  const clearImages = useCallback(() => {
    setUploadedImages((prev) => {
      Object.values(prev).forEach((img) => {
        if (img?.previewUrl.startsWith('blob:')) {
          URL.revokeObjectURL(img.previewUrl);
        }
      });
      return {};
    });
  }, []);

  const resetScreeningFlow = useCallback(() => {
    clearAssessmentDraft();
    setDraft(EMPTY_ASSESSMENT_DRAFT);
    clearImages();
  }, [clearImages]);

  const signOutDemo = useCallback(() => {
    void logout();
    resetDemoSession();
    clearImages();
    setProfile(loadProfile());
    setConsent(loadConsentSettings());
    setHistory(loadScreeningHistory());
    setDraft(EMPTY_ASSESSMENT_DRAFT);
  }, [clearImages]);

  return (
    <EyeCareContext.Provider
      value={{
        profile,
        updateProfile,
        consent,
        updateConsent,
        history,
        addReport,
        getReportById,
        draft,
        updateDraft,
        resetScreeningFlow,
        uploadedImages,
        setSlotImage,
        removeSlotImage,
        clearImages,
        signOutDemo,
      }}
    >
      {children}
    </EyeCareContext.Provider>
  );
}

export function useEyeCare() {
  const ctx = useContext(EyeCareContext);
  if (!ctx) {
    throw new Error('useEyeCare must be used inside EyeCareProvider');
  }
  return ctx;
}
