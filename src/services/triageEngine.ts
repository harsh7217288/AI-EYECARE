import {
  DURATION_OPTIONS,
  RISK_FACTOR_OPTIONS,
  SYMPTOM_OPTIONS,
} from '../data/mockData';
import {
  PatientProfile,
  ScreeningReport,
  SymptomAssessmentDraft,
  TriageUrgency,
  UploadedEyeImage,
} from '../types/eyecare';

export interface SafetyEvaluation {
  hasCriticalRedFlag: boolean;
  criticalReasons: string[];
  hasCautionFlag: boolean;
  cautionReasons: string[];
}

export interface ApiSafetyFallback {
  minimumUrgency: TriageUrgency;
  triggeredRedFlags: string[];
  sameDayReasons: string[];
  rulesetVersion: string;
  provisionalNotice: string;
}

export class ScreeningApiError extends Error {
  public readonly code: string;
  public readonly safetyFallback?: ApiSafetyFallback;

  constructor(message: string, code: string, safetyFallback?: ApiSafetyFallback) {
    super(message);
    this.code = code;
    this.safetyFallback = safetyFallback;
  }
}

/**
 * Evaluates immediate safety-critical symptoms and risk factors synchronously
 * on the client before any server/Gemini analysis step.
 */
export function evaluateImmediateSafety(draft: SymptomAssessmentDraft): SafetyEvaluation {
  const criticalReasons: string[] = [];
  const cautionReasons: string[] = [];

  if (draft.riskFactors.includes('chemical_exposure')) {
    criticalReasons.push(
      'Chemical or liquid splash exposure requires immediate continuous water/saline irrigation and emergency care.'
    );
  }
  if (draft.riskFactors.includes('penetrating_object')) {
    criticalReasons.push(
      'Suspected penetrating injury or embedded object requires immediate emergency ophthalmic care without rubbing or pressing the eye.'
    );
  }
  if (draft.riskFactors.includes('eye_trauma')) {
    criticalReasons.push(
      'Direct eye injury or high-speed impact requires urgent physical slit-lamp inspection.'
    );
  }
  if (draft.riskFactors.includes('sudden_vision_change')) {
    criticalReasons.push(
      'Sudden vision loss, dark shadows, or flashes require immediate ophthalmic evaluation.'
    );
  }
  if (draft.riskFactors.includes('severe_pain')) {
    criticalReasons.push(
      'Severe or worsening eye pain requires prompt in-person medical assessment.'
    );
  }

  if (
    draft.notes &&
    /\b(chemical|bleach|acid|alkali|penetrat|embedded|metal\s*shard|sudden\s+blind|lost\s+vision)\b/i.test(
      draft.notes
    )
  ) {
    criticalReasons.push(
      'Your written note mentions an urgent injury, chemical contact, or sudden vision change requiring immediate emergency care.'
    );
  }

  if (draft.symptoms.includes('pain')) {
    cautionReasons.push('Eye pain should be evaluated in person rather than monitored at home.');
  }
  if (draft.symptoms.includes('blurred_vision')) {
    cautionReasons.push('New or worsening blurred vision requires professional visual acuity testing.');
  }
  if (draft.symptoms.includes('light_sensitivity')) {
    cautionReasons.push('Light sensitivity (photophobia) can indicate deeper corneal or internal inflammation.');
  }
  if (draft.riskFactors.includes('contact_lens_use') && draft.symptoms.length > 0) {
    cautionReasons.push('Remove contact lenses immediately when eye symptoms are present.');
  }
  if (draft.riskFactors.includes('recent_eye_surgery')) {
    cautionReasons.push('Recent eye surgery symptoms should be reported directly to your surgical clinic.');
  }

  return {
    hasCriticalRedFlag: criticalReasons.length > 0,
    criticalReasons: Array.from(new Set(criticalReasons)),
    hasCautionFlag: cautionReasons.length > 0,
    cautionReasons: Array.from(new Set(cautionReasons)),
  };
}

interface ServerScreeningResponse {
  ok: boolean;
  error?: string;
  code?: string;
  safetyFallback?: ApiSafetyFallback;
  report?: {
    urgency: TriageUrgency;
    reported_symptoms: string[];
    visible_observations: string[];
    image_quality: 'adequate' | 'poor' | 'unable_to_assess';
    red_flags: string[];
    next_step: string;
    general_safety_guidance: string[];
    clinician_review_required: boolean;
    limitations: string;
    ruleset_version: string;
    provisional_ruleset_notice: string;
    safety_override_applied: boolean;
  };
}

function getUrgencyCopy(urgency: TriageUrgency): { title: string; summary: string } {
  switch (urgency) {
    case 'emergency':
      return {
        title: 'Emergency care advised now',
        summary:
          'High-priority safety indicators were identified. Seek immediate in-person emergency eye care rather than waiting.',
      };
    case 'same_day':
      return {
        title: 'Same-day professional assessment advised',
        summary:
          'Your symptom pattern or risk context warrants prompt same-day slit-lamp examination by an optometrist or ophthalmologist.',
      };
    case 'routine':
      return {
        title: 'Routine professional assessment recommended',
        summary:
          'No immediate emergency indicators were detected, though an in-person professional eye exam remains appropriate to evaluate ongoing discomfort.',
      };
    default:
      return {
        title: 'Unable to assess reliably — professional exam advised',
        summary:
          'Available inputs or image clarity are insufficient for a reliable preliminary interpretation. Seek an in-person eye-care evaluation.',
      };
  }
}

export async function submitEyeScreeningToApi(params: {
  draft: SymptomAssessmentDraft;
  profile: PatientProfile;
  images: UploadedEyeImage[];
  consentConfirmed: boolean;
}): Promise<ScreeningReport> {
  const { draft, profile, images, consentConfirmed } = params;

  const formData = new FormData();
  formData.append('symptoms', JSON.stringify(draft.symptoms));
  formData.append('affectedEye', draft.affectedEye);
  formData.append('duration', draft.duration);
  formData.append('riskFactors', JSON.stringify(draft.riskFactors));
  formData.append('patientAge', String(profile.age || 30));
  formData.append('contactLensUsage', profile.contactLensUsage || 'none');
  formData.append('notes', draft.notes || '');
  formData.append('consentConfirmed', String(consentConfirmed));

  for (const img of images) {
    if (img.file) {
      formData.append(img.slot, img.file, img.fileName);
    }
  }

  let response: Response;
  try {
    response = await fetch('/api/eye-screening', {
      method: 'POST',
      body: formData,
    });
  } catch {
    const localSafety = evaluateImmediateSafety(draft);
    throw new ScreeningApiError(
      'Network error while reaching the screening server. Your inputs and photos are preserved so you can retry.',
      'NETWORK_ERROR',
      localSafety.hasCriticalRedFlag || localSafety.hasCautionFlag
        ? {
            minimumUrgency: localSafety.hasCriticalRedFlag ? 'emergency' : 'same_day',
            triggeredRedFlags: localSafety.criticalReasons,
            sameDayReasons: localSafety.cautionReasons,
            rulesetVersion: 'provisional-v0.1.0',
            provisionalNotice:
              'Provisional — pending formal review by qualified eye-care professionals',
          }
        : undefined
    );
  }

  let data: ServerScreeningResponse;
  try {
    data = (await response.json()) as ServerScreeningResponse;
  } catch {
    throw new ScreeningApiError(
      'Received an invalid response from the screening server. Please retry.',
      'INVALID_SERVER_RESPONSE'
    );
  }

  if (!response.ok || !data.ok || !data.report) {
    throw new ScreeningApiError(
      data.error || 'Unable to complete eye screening right now. Please retry.',
      data.code || 'SCREENING_FAILED',
      data.safetyFallback
    );
  }

  const serverReport = data.report;
  const copy = getUrgencyCopy(serverReport.urgency);

  const affectedEyeLabel =
    draft.affectedEye === 'left'
      ? 'Left eye'
      : draft.affectedEye === 'right'
        ? 'Right eye'
        : draft.affectedEye === 'both'
          ? 'Both eyes'
          : 'Not specified';

  const durationLabel =
    DURATION_OPTIONS.find((d) => d.id === draft.duration)?.label ?? 'Not specified';

  const symptomLabels =
    serverReport.reported_symptoms.length > 0
      ? serverReport.reported_symptoms
      : draft.symptoms.map((id) => SYMPTOM_OPTIONS.find((s) => s.id === id)?.label ?? id);

  const riskFlagsTriggered = draft.riskFactors.map(
    (id) => RISK_FACTOR_OPTIONS.find((r) => r.id === id)?.label ?? id
  );

  return {
    id: `screening-${Date.now()}`,
    createdAt: new Date().toISOString(),
    isDemoData: false,
    source: 'gemini',
    urgency: serverReport.urgency,
    urgencyTitle: copy.title,
    urgencySummary: copy.summary,
    symptomsReported: symptomLabels,
    affectedEyeLabel,
    durationLabel,
    riskFlagsTriggered,
    redFlags: serverReport.red_flags,
    limitedObservations: serverReport.visible_observations,
    imageQualityStatus: serverReport.image_quality,
    safetyWarnings: [
      ...serverReport.red_flags,
      serverReport.limitations,
    ],
    recommendedNextAction: serverReport.next_step,
    educationalGuidance: serverReport.general_safety_guidance,
    limitations: serverReport.limitations,
    clinicianReviewRequired: serverReport.clinician_review_required,
    rulesetVersion: serverReport.ruleset_version,
    provisionalRulesetNotice: serverReport.provisional_ruleset_notice,
    safetyOverrideApplied: serverReport.safety_override_applied,
    imagesIncludedCount: images.length,
  };
}
