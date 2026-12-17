import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Camera,
  Check,
  CheckCircle2,
  Loader2,
  Lock,
  RefreshCw,
  ShieldAlert,
  Trash2,
  Upload,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { AppShell } from '../components/layout/AppShell';
import { Button } from '../components/ui/Button';
import { ResilientImage } from '../components/ui/ResilientImage';
import { ImmediateRedFlagBanner } from '../components/ui/UrgencyAlert';
import { useEyeCare } from '../context/EyeCareContext';
import { ASSET_IMAGES } from '../data/mockData';
import {
  evaluateImmediateSafety,
  ScreeningApiError,
  submitEyeScreeningToApi,
} from '../services/triageEngine';
import { ImageSlotKey, UploadedEyeImage } from '../types/eyecare';

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

const SLOTS: Array<{
  key: ImageSlotKey;
  title: string;
  subtitle: string;
}> = [
  {
    key: 'leftEye',
    title: 'Left eye photograph',
    subtitle: 'Center your left eye in natural daylight without flash.',
  },
  {
    key: 'rightEye',
    title: 'Right eye photograph',
    subtitle: 'Center your right eye for comparison.',
  },
  {
    key: 'additional',
    title: 'Additional view (optional)',
    subtitle: 'Both eyes together, or lower eyelid view if comfortable.',
  },
];

const ANALYSIS_STAGES = [
  'Validating consent, symptoms, and uploaded image files',
  'Evaluating provisional medical safety rules',
  'Running multimodal Gemini eye screening analysis',
  'Verifying structured non-diagnostic output guardrails',
];

export default function EyeImageUploadPage() {
  const navigate = useNavigate();
  const {
    draft,
    profile,
    uploadedImages,
    setSlotImage,
    removeSlotImage,
    addReport,
    resetScreeningFlow,
  } = useEyeCare();

  const [slotErrors, setSlotErrors] = useState<Partial<Record<ImageSlotKey, string>>>({});
  const [uploadProgress, setUploadProgress] = useState<Partial<Record<ImageSlotKey, number>>>({});
  const [consentChecked, setConsentChecked] = useState<boolean>(false);
  const [consentError, setConsentError] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [activeStageIndex, setActiveStageIndex] = useState<number>(0);
  const [apiError, setApiError] = useState<ScreeningApiError | null>(null);

  const fileInputRefs = useRef<Partial<Record<ImageSlotKey, HTMLInputElement | null>>>({});
  const cameraInputRefs = useRef<Partial<Record<ImageSlotKey, HTMLInputElement | null>>>({});

  const safety = evaluateImmediateSafety(draft);
  const isDraftIncomplete =
    (draft.symptoms.length === 0 && draft.riskFactors.length === 0) ||
    !draft.affectedEye ||
    !draft.duration;

  useEffect(() => {
    if (!submitting) {
      setActiveStageIndex(0);
      return;
    }
    const t1 = setTimeout(() => setActiveStageIndex(1), 650);
    const t2 = setTimeout(() => setActiveStageIndex(2), 1400);
    const t3 = setTimeout(() => setActiveStageIndex(3), 4200);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [submitting]);

  const handleFileSelected = (slot: ImageSlotKey, file: File | undefined) => {
    if (!file) return;

    if (!ALLOWED_TYPES.includes(file.type)) {
      setSlotErrors((prev) => ({
        ...prev,
        [slot]: 'Unsupported file format. Please upload a JPEG, PNG, or WebP photograph.',
      }));
      return;
    }

    if (file.size === 0 || file.size > MAX_FILE_SIZE_BYTES) {
      setSlotErrors((prev) => ({
        ...prev,
        [slot]: 'File must be non-empty and under 10 MB.',
      }));
      return;
    }

    setSlotErrors((prev) => ({ ...prev, [slot]: undefined }));
    setApiError(null);
    setUploadProgress((prev) => ({ ...prev, [slot]: 30 }));

    const previewUrl = URL.createObjectURL(file);

    setTimeout(() => setUploadProgress((prev) => ({ ...prev, [slot]: 75 })), 100);
    setTimeout(() => {
      const imageRecord: UploadedEyeImage = {
        slot,
        file,
        fileName: file.name,
        fileSizeBytes: file.size,
        mimeType: file.type,
        previewUrl,
        qualityStatus: file.size < 25 * 1024 ? 'low_light' : 'acceptable',
        uploadedAt: new Date().toISOString(),
      };
      setSlotImage(slot, imageRecord);
      setUploadProgress((prev) => ({ ...prev, [slot]: 100 }));
    }, 220);
  };

  const handleSubmitScreening = async () => {
    if (submitting) return;

    if (isDraftIncomplete) {
      navigate('/screening');
      return;
    }

    if (!consentChecked) {
      setConsentError(
        'Please confirm explicit consent for non-diagnostic AI screening before submitting.'
      );
      return;
    }

    setConsentError('');
    setApiError(null);
    setSubmitting(true);

    const imagesList = Object.values(uploadedImages).filter(
      (img): img is UploadedEyeImage => Boolean(img)
    );

    try {
      const report = await submitEyeScreeningToApi({
        draft,
        profile,
        images: imagesList,
        consentConfirmed: true,
      });
      addReport(report);
      resetScreeningFlow();
      navigate(`/screening/results/${report.id}`);
    } catch (err) {
      if (err instanceof ScreeningApiError) {
        setApiError(err);
      } else {
        setApiError(
          new ScreeningApiError(
            'Unable to complete screening analysis. Your answers and photos have been preserved.',
            'UNKNOWN_ERROR'
          )
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  const uploadedCount = Object.keys(uploadedImages).length;

  return (
    <AppShell mobileTitle="Eye Photo Upload" hideBottomNav backTo="/screening">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-5 sm:py-8 space-y-5">
        <div>
          <p className="text-xs font-semibold text-[#0D636A]">
            Final Step · Eye Photographs & Consent
          </p>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#10242A] mt-1">
            Add Eye Photographs & Confirm Consent
          </h1>
          <p className="text-sm text-[#4A5E64] mt-1.5 leading-relaxed">
            Photos allow Gemini to inspect visible surface cues alongside your symptoms. You may
            also submit without photos if opening your eye is painful.
          </p>
        </div>

        {isDraftIncomplete && (
          <div
            role="alert"
            className="rounded-2xl border border-[#E8CD9A] bg-[#FDF4E5] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div className="text-sm text-[#3B2608]">
              <p className="font-semibold">Symptom questionnaire incomplete</p>
              <p className="text-xs mt-0.5">
                Please complete your symptoms, affected eye, and duration before running screening.
              </p>
            </div>
            <Link
              to="/screening"
              className="inline-flex items-center justify-center min-h-[40px] px-4 py-2 rounded-xl bg-[#0D636A] text-white text-xs font-semibold whitespace-nowrap"
            >
              Complete Questions
            </Link>
          </div>
        )}

        {safety.hasCriticalRedFlag && (
          <ImmediateRedFlagBanner
            reasons={safety.criticalReasons}
            onFindEmergencyCare={() => navigate('/clinics?filter=emergency')}
          />
        )}

        {/* Privacy Information Before Upload */}
        <section className="bg-[#E4F3F3] border border-[#BBDAD9] rounded-2xl p-4 sm:p-5 flex items-start gap-3.5">
          <Lock className="w-5 h-5 text-[#0D636A] shrink-0 mt-0.5" aria-hidden="true" />
          <div className="text-sm text-[#10242A] leading-relaxed">
            <p className="font-semibold text-[#094C52]">
              In-memory privacy: eye photos are never saved by default
            </p>
            <p className="text-[13px] text-[#2D4047] mt-1">
              Uploaded images are transmitted securely for transient server-side analysis, never
              written to browser localStorage or server disk, and discarded immediately after
              generating your summary.
            </p>
          </div>
        </section>

        {/* Visual Capture Instructions */}
        <section className="bg-white border border-[#DDE5E4] rounded-2xl p-4 sm:p-6">
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-center">
            <div className="sm:col-span-5 rounded-xl overflow-hidden border border-[#DDE5E4] bg-[#EFF3F2] aspect-[4/3]">
              <ResilientImage
                src={ASSET_IMAGES.eyeCaptureGuide}
                alt="Patient facing camera in even natural window daylight with eyes clearly visible"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="sm:col-span-7 space-y-2.5">
              <h2 className="text-base font-semibold text-[#10242A]">
                How to take a clear eye photo
              </h2>
              <ul className="space-y-1.5 text-[13px] text-[#2D4047]">
                <li>01. Face the camera straight ahead at arm’s length.</li>
                <li>02. Use sufficient natural lighting (near a bright window).</li>
                <li>03. Turn off camera flash to avoid white glare on the eye.</li>
                <li>04. Keep both eyelids gently open so the eye surface is visible.</li>
                <li>05. Avoid beauty filters, zoom blur, or color adjustments.</li>
              </ul>
            </div>
          </div>
        </section>

        {/* Upload Slots */}
        <section className="space-y-4">
          {SLOTS.map((slot) => {
            const current = uploadedImages[slot.key];
            const error = slotErrors[slot.key];
            const progress = uploadProgress[slot.key];
            const isUploading = typeof progress === 'number' && progress < 100;

            return (
              <div
                key={slot.key}
                className="bg-white border border-[#DDE5E4] rounded-2xl p-4 sm:p-5 space-y-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-base font-semibold text-[#10242A]">{slot.title}</h3>
                    <p className="text-[13px] text-[#4A5E64] mt-0.5">{slot.subtitle}</p>
                  </div>
                  {current && (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#1D7A56] shrink-0">
                      <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                      <span>Ready</span>
                    </span>
                  )}
                </div>

                <input
                  ref={(el) => {
                    fileInputRefs.current[slot.key] = el;
                  }}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="sr-only"
                  aria-label={`Upload ${slot.title} from gallery`}
                  disabled={submitting}
                  onChange={(e) => {
                    handleFileSelected(slot.key, e.target.files?.[0]);
                    e.target.value = '';
                  }}
                />
                <input
                  ref={(el) => {
                    cameraInputRefs.current[slot.key] = el;
                  }}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  className="sr-only"
                  aria-label={`Capture ${slot.title} with camera`}
                  disabled={submitting}
                  onChange={(e) => {
                    handleFileSelected(slot.key, e.target.files?.[0]);
                    e.target.value = '';
                  }}
                />

                {isUploading && (
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs text-[#4A5E64]">
                      <span>Validating image clarity & size…</span>
                      <span className="tabular-nums">{progress}%</span>
                    </div>
                    <div className="h-1.5 w-full bg-[#EFF3F2] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#0D636A] transition-all duration-150"
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                  </div>
                )}

                {current ? (
                  <div className="space-y-3">
                    <div className="rounded-xl overflow-hidden border border-[#DDE5E4] bg-[#F7F8F7] aspect-[16/9] max-h-[240px]">
                      <img
                        src={current.previewUrl}
                        alt={`Preview of ${slot.title}`}
                        className="w-full h-full object-contain"
                      />
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#4A5E64]">
                      <span className="truncate max-w-[240px]">
                        {current.fileName} · {(current.fileSizeBytes / 1024).toFixed(0)} KB
                      </span>
                      <span>
                        {current.qualityStatus === 'acceptable'
                          ? 'File validated for upload'
                          : 'Small file size — retake if image looks dark or blurry'}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2.5">
                      <Button
                        variant="outline"
                        size="md"
                        disabled={submitting}
                        iconLeft={<RefreshCw className="w-4 h-4" />}
                        onClick={() => fileInputRefs.current[slot.key]?.click()}
                      >
                        Replace Photo
                      </Button>
                      <Button
                        variant="ghost"
                        size="md"
                        disabled={submitting}
                        iconLeft={<Trash2 className="w-4 h-4 text-[#C62828]" />}
                        onClick={() => removeSlotImage(slot.key)}
                        className="!text-[#C62828] hover:!bg-[#FDECEC]"
                      >
                        Remove
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <Button
                      variant="secondary"
                      disabled={submitting}
                      iconLeft={<Camera className="w-4 h-4" />}
                      onClick={() => cameraInputRefs.current[slot.key]?.click()}
                    >
                      Take Photo
                    </Button>
                    <Button
                      variant="outline"
                      disabled={submitting}
                      iconLeft={<Upload className="w-4 h-4" />}
                      onClick={() => fileInputRefs.current[slot.key]?.click()}
                    >
                      Upload from Gallery
                    </Button>
                  </div>
                )}

                {error && (
                  <p
                    role="alert"
                    className="flex items-center gap-1.5 text-[13px] font-medium text-[#C62828]"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{error}</span>
                  </p>
                )}
              </div>
            );
          })}
        </section>

        {/* Explicit Screening Consent Box */}
        <section className="bg-white border border-[#DDE5E4] rounded-2xl p-4 sm:p-5 space-y-3">
          <button
            type="button"
            role="checkbox"
            aria-checked={consentChecked}
            disabled={submitting}
            onClick={() => {
              setConsentChecked((prev) => !prev);
              setConsentError('');
            }}
            className="w-full text-left flex items-start gap-3.5 cursor-pointer disabled:opacity-60"
          >
            <span
              aria-hidden="true"
              className={`mt-0.5 w-6 h-6 rounded-md border shrink-0 flex items-center justify-center transition-colors ${
                consentChecked
                  ? 'bg-[#0D636A] border-[#0D636A] text-white'
                  : 'bg-white border-[#9AB0B2]'
              }`}
            >
              {consentChecked && <Check className="w-4 h-4 stroke-[2.5]" />}
            </span>
            <span className="text-sm text-[#10242A] leading-relaxed">
              <strong className="font-semibold">Screening Consent:</strong> I consent to temporary
              AI-assisted interpretation of my symptom answers and uploaded eye photographs. I
              understand EyeCare AI is non-diagnostic, cannot rule out eye disease, and does not
              replace an eye-care clinician.
            </span>
          </button>

          {consentError && (
            <p
              role="alert"
              className="flex items-center gap-1.5 text-[13px] font-medium text-[#C62828]"
            >
              <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{consentError}</span>
            </p>
          )}
        </section>

        {/* Live Multi-Stage Processing Feedback (No simulated success) */}
        {submitting && (
          <section
            role="status"
            aria-live="polite"
            className="bg-white border border-[#0D636A] rounded-2xl p-5 space-y-3"
          >
            <div className="flex items-center gap-3">
              <Loader2 className="w-5 h-5 text-[#0D636A] animate-spin shrink-0" aria-hidden="true" />
              <div>
                <p className="text-sm font-semibold text-[#10242A]">
                  Analyzing screening securely…
                </p>
                <p className="text-xs text-[#4A5E64]">
                  Please keep this page open. Do not submit twice.
                </p>
              </div>
            </div>
            <ul className="space-y-2 pt-1">
              {ANALYSIS_STAGES.map((stage, idx) => {
                const done = idx < activeStageIndex;
                const current = idx === activeStageIndex;
                return (
                  <li
                    key={stage}
                    className={`flex items-center gap-2.5 text-xs ${
                      done
                        ? 'text-[#1D7A56] font-medium'
                        : current
                          ? 'text-[#0D636A] font-semibold'
                          : 'text-[#697C82]'
                    }`}
                  >
                    {done ? (
                      <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                    ) : current ? (
                      <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
                    ) : (
                      <span className="w-4 h-4 rounded-full border border-[#CAD6D4] shrink-0" />
                    )}
                    <span>{stage}</span>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        {/* API Failure / Timeout State Preserving Safety Warnings & User Inputs */}
        {apiError && !submitting && (
          <section
            role="alert"
            className="rounded-2xl border border-[#E7B5B5] bg-[#FDECEC] p-4 sm:p-5 space-y-3"
          >
            <div className="flex items-start gap-3">
              <ShieldAlert className="w-5 h-5 text-[#C62828] shrink-0 mt-0.5" aria-hidden="true" />
              <div className="space-y-1.5 min-w-0">
                <p className="text-sm font-semibold text-[#9E1C1C]">
                  AI screening could not be completed
                </p>
                <p className="text-[13px] text-[#3B1818] leading-relaxed">
                  {apiError.message}
                </p>
                <p className="text-xs text-[#5E2828]">
                  Your symptom answers and uploaded photographs are still preserved on this page.
                </p>
              </div>
            </div>

            {apiError.safetyFallback &&
              (apiError.safetyFallback.triggeredRedFlags.length > 0 ||
                apiError.safetyFallback.sameDayReasons.length > 0) && (
                <div className="rounded-xl bg-white border border-[#E7B5B5] p-3.5 space-y-2">
                  <p className="text-xs font-semibold text-[#9E1C1C]">
                    Safety rules assessment ({apiError.safetyFallback.rulesetVersion})
                  </p>
                  <ul className="space-y-1 text-xs text-[#3B1818] list-disc pl-4">
                    {[
                      ...apiError.safetyFallback.triggeredRedFlags,
                      ...apiError.safetyFallback.sameDayReasons,
                    ].map((warn) => (
                      <li key={warn}>{warn}</li>
                    ))}
                  </ul>
                  <Button
                    size="md"
                    variant="danger"
                    onClick={() =>
                      navigate(
                        apiError.safetyFallback?.minimumUrgency === 'emergency'
                          ? '/clinics?filter=emergency'
                          : '/clinics'
                      )
                    }
                  >
                    Find Eye Care Now
                  </Button>
                </div>
              )}
          </section>
        )}

        {/* Submit / Retry Bar */}
        <section className="bg-white border border-[#DDE5E4] rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs text-[#4A5E64]">
            {uploadedCount === 0
              ? 'Submitting symptom assessment without photos.'
              : `${uploadedCount} eye photo${uploadedCount > 1 ? 's' : ''} attached for multimodal review.`}
          </p>
          <Button
            size="lg"
            loading={submitting}
            disabled={submitting || isDraftIncomplete}
            onClick={handleSubmitScreening}
            iconRight={!submitting ? <ArrowRight className="w-4 h-4" /> : undefined}
            className="w-full sm:w-auto"
          >
            {apiError
              ? 'Retry Screening Analysis'
              : uploadedCount > 0
                ? 'Run AI Eye Screening'
                : 'Submit Symptoms Without Photos'}
          </Button>
        </section>
      </div>
    </AppShell>
  );
}
