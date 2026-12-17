import {
  DEFAULT_CONSENT_SETTINGS,
  DEFAULT_DEMO_PROFILE,
  DEMO_SCREENING_HISTORY,
} from '../data/mockData';
import {
  ConsentSettings,
  PatientProfile,
  ScreeningReport,
  SymptomAssessmentDraft,
  TriageUrgency,
} from '../types/eyecare';

const KEYS = {
  PROFILE: 'eyecare_ai_profile_v1',
  CONSENT: 'eyecare_ai_consent_v1',
  HISTORY: 'eyecare_ai_history_v1',
  DRAFT: 'eyecare_ai_assessment_draft_v1',
} as const;

export function loadProfile(): PatientProfile {
  try {
    const raw = localStorage.getItem(KEYS.PROFILE);
    if (!raw) return DEFAULT_DEMO_PROFILE;
    return JSON.parse(raw) as PatientProfile;
  } catch {
    return DEFAULT_DEMO_PROFILE;
  }
}

export function saveProfile(profile: PatientProfile): void {
  try {
    localStorage.setItem(KEYS.PROFILE, JSON.stringify(profile));
  } catch {
    // Ignore storage quota errors in restricted frames
  }
}

export function loadConsentSettings(): ConsentSettings {
  try {
    const raw = localStorage.getItem(KEYS.CONSENT);
    if (!raw) return DEFAULT_CONSENT_SETTINGS;
    return JSON.parse(raw) as ConsentSettings;
  } catch {
    return DEFAULT_CONSENT_SETTINGS;
  }
}

export function saveConsentSettings(consent: ConsentSettings): void {
  try {
    localStorage.setItem(KEYS.CONSENT, JSON.stringify(consent));
  } catch {
    // Ignore storage quota errors
  }
}

function normalizeUrgency(raw: string): TriageUrgency {
  if (raw === 'urgent') return 'same_day';
  if (raw === 'unable_to_assess') return 'uncertain';
  if (raw === 'emergency' || raw === 'same_day' || raw === 'routine' || raw === 'uncertain') {
    return raw;
  }
  return 'uncertain';
}

export function loadScreeningHistory(): ScreeningReport[] {
  try {
    const raw = localStorage.getItem(KEYS.HISTORY);
    if (!raw) return DEMO_SCREENING_HISTORY;
    const parsed = JSON.parse(raw) as Array<Partial<ScreeningReport> & { urgency: string }>;
    return parsed.map((item) => ({
      ...DEMO_SCREENING_HISTORY[0],
      ...item,
      urgency: normalizeUrgency(item.urgency),
      source: item.source ?? (item.isDemoData ? 'demo' : 'gemini'),
      redFlags: item.redFlags ?? [],
      limitations:
        item.limitations ??
        'Screening summaries are non-diagnostic and cannot rule out underlying eye disease.',
      clinicianReviewRequired: item.clinicianReviewRequired ?? true,
      rulesetVersion: item.rulesetVersion ?? 'provisional-v0.1.0',
      provisionalRulesetNotice:
        item.provisionalRulesetNotice ??
        'Provisional — pending formal review by qualified eye-care professionals',
      safetyOverrideApplied: item.safetyOverrideApplied ?? false,
      imageQualityStatus:
        item.imageQualityStatus === 'adequate' ||
        item.imageQualityStatus === 'poor' ||
        item.imageQualityStatus === 'unable_to_assess'
          ? item.imageQualityStatus
          : 'unable_to_assess',
    }));
  } catch {
    return DEMO_SCREENING_HISTORY;
  }
}

export function saveScreeningReport(report: ScreeningReport): ScreeningReport[] {
  const existing = loadScreeningHistory();
  const updated = [report, ...existing.filter((r) => r.id !== report.id)];
  try {
    localStorage.setItem(KEYS.HISTORY, JSON.stringify(updated));
  } catch {
    // Ignore storage quota errors
  }
  return updated;
}

export const EMPTY_ASSESSMENT_DRAFT: SymptomAssessmentDraft = {
  symptoms: [],
  affectedEye: '',
  duration: '',
  riskFactors: [],
  notes: '',
};

export function loadAssessmentDraft(): SymptomAssessmentDraft {
  try {
    const raw = localStorage.getItem(KEYS.DRAFT);
    if (!raw) return EMPTY_ASSESSMENT_DRAFT;
    return JSON.parse(raw) as SymptomAssessmentDraft;
  } catch {
    return EMPTY_ASSESSMENT_DRAFT;
  }
}

export function saveAssessmentDraft(draft: SymptomAssessmentDraft): void {
  try {
    localStorage.setItem(KEYS.DRAFT, JSON.stringify(draft));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearAssessmentDraft(): void {
  try {
    localStorage.removeItem(KEYS.DRAFT);
  } catch {
    // Ignore storage quota errors
  }
}

export function resetDemoSession(): void {
  try {
    localStorage.removeItem(KEYS.DRAFT);
    localStorage.removeItem(KEYS.PROFILE);
    localStorage.removeItem(KEYS.CONSENT);
    localStorage.removeItem(KEYS.HISTORY);
    sessionStorage.removeItem('eyecare_cv_session');
  } catch {
    // Ignore storage errors
  }
}
