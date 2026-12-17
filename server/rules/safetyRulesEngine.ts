import type {
  GeminiScreeningOutput,
  ValidatedScreeningRequest,
} from '../validation/screeningSchema.ts';

export type ScreeningUrgency = 'emergency' | 'same_day' | 'routine' | 'uncertain';

export const SAFETY_RULESET_META = {
  version: 'provisional-v0.1.0',
  status: 'Provisional — pending formal review by qualified eye-care professionals',
  clinicianReviewRequired: true,
} as const;

const URGENCY_RANK: Record<ScreeningUrgency, number> = {
  routine: 1,
  uncertain: 2,
  same_day: 3,
  emergency: 4,
};

const CRITICAL_NOTE_KEYWORDS: Array<{ pattern: RegExp; reason: string }> = [
  {
    pattern: /\b(chemical|bleach|acid|alkali|lye|solvent|ammonia|detergent|splash)\b/i,
    reason: 'Notes mention possible chemical or hazardous liquid contact.',
  },
  {
    pattern: /\b(penetrat|embedded|metal\s*shard|glass\s*in|impaled|puncture)\b/i,
    reason: 'Notes describe a suspected penetrating injury or embedded object.',
  },
  {
    pattern: /\b(sudden\s+blind|lost\s+vision|vision\s+gone|curtain\s+over|dark\s+shadow)\b/i,
    reason: 'Notes describe sudden vision loss or visual field shadow.',
  },
  {
    pattern: /\b(unbearable\s+pain|severe\s+pain|excruciating)\b/i,
    reason: 'Notes describe severe eye pain.',
  },
];

export interface DeterministicSafetyEvaluation {
  rulesetVersion: string;
  provisionalNotice: string;
  minimumUrgency: ScreeningUrgency;
  triggeredRedFlags: string[];
  sameDayReasons: string[];
  safetyOverrideApplied: boolean;
}

export function evaluateDeterministicSafetyRules(
  input: ValidatedScreeningRequest
): DeterministicSafetyEvaluation {
  const triggeredRedFlags: string[] = [];
  const sameDayReasons: string[] = [];

  if (input.riskFactors.includes('chemical_exposure')) {
    triggeredRedFlags.push(
      'Chemical or hazardous liquid exposure requires immediate continuous water/saline irrigation and emergency care.'
    );
  }
  if (input.riskFactors.includes('penetrating_object')) {
    triggeredRedFlags.push(
      'Suspected penetrating injury or embedded object requires immediate emergency ophthalmic care without pressing or rubbing the eye.'
    );
  }
  if (input.riskFactors.includes('eye_trauma')) {
    triggeredRedFlags.push(
      'Direct eye trauma or high-velocity impact requires urgent emergency ophthalmic evaluation.'
    );
  }
  if (input.riskFactors.includes('sudden_vision_change')) {
    triggeredRedFlags.push(
      'Sudden vision loss, curtain-like shadow, or acute flashes require immediate emergency evaluation.'
    );
  }
  if (input.riskFactors.includes('severe_pain')) {
    triggeredRedFlags.push(
      'Severe or worsening eye pain requires immediate in-person emergency assessment.'
    );
  }

  for (const check of CRITICAL_NOTE_KEYWORDS) {
    if (input.notes && check.pattern.test(input.notes)) {
      triggeredRedFlags.push(check.reason);
    }
  }

  // Same-day / priority indicators
  if (input.symptoms.includes('pain')) {
    sameDayReasons.push('Eye pain warrants same-day professional slit-lamp evaluation.');
  }
  if (input.symptoms.includes('blurred_vision')) {
    sameDayReasons.push('Blurred vision requires prompt visual acuity and ocular examination.');
  }
  if (input.symptoms.includes('light_sensitivity')) {
    sameDayReasons.push('Light sensitivity (photophobia) requires prompt corneal/anterior eye check.');
  }
  if (
    (input.riskFactors.includes('contact_lens_use') || input.contactLensUsage !== 'none') &&
    (input.symptoms.includes('redness') ||
      input.symptoms.includes('pain') ||
      input.symptoms.includes('watering') ||
      input.symptoms.includes('light_sensitivity') ||
      input.symptoms.includes('foreign_body'))
  ) {
    sameDayReasons.push(
      'Contact lens wearers with new eye symptoms require same-day evaluation and must keep lenses out.'
    );
  }
  if (input.riskFactors.includes('eye_discharge')) {
    sameDayReasons.push('Thick ocular discharge should be examined promptly by an eye-care clinician.');
  }
  if (input.riskFactors.includes('recent_eye_surgery')) {
    sameDayReasons.push('Symptoms following recent eye surgery require prompt surgical clinic contact.');
  }

  let minimumUrgency: ScreeningUrgency = 'routine';
  if (triggeredRedFlags.length > 0) {
    minimumUrgency = 'emergency';
  } else if (sameDayReasons.length > 0) {
    minimumUrgency = 'same_day';
  }

  return {
    rulesetVersion: SAFETY_RULESET_META.version,
    provisionalNotice: SAFETY_RULESET_META.status,
    minimumUrgency,
    triggeredRedFlags: Array.from(new Set(triggeredRedFlags)),
    sameDayReasons: Array.from(new Set(sameDayReasons)),
    safetyOverrideApplied: minimumUrgency !== 'routine',
  };
}

export interface FinalScreenedReport extends GeminiScreeningOutput {
  ruleset_version: string;
  provisional_ruleset_notice: string;
  safety_override_applied: boolean;
  deterministic_urgency: ScreeningUrgency;
  ai_suggested_urgency: ScreeningUrgency;
}

/**
 * Enforces deterministic rule priority over Gemini output:
 * 1. Safety-critical escalation always takes precedence.
 * 2. Gemini cannot downgrade emergency or same_day minimum urgency.
 * 3. Uncertain cases and inadequate images never reassure the patient.
 * 4. Absence of red flags never claims the patient is healthy or rules out disease.
 */
export function enforceSafetyRulesOnAiResult(
  aiOutput: GeminiScreeningOutput,
  safetyEval: DeterministicSafetyEvaluation,
  imageCount: number
): FinalScreenedReport {
  const aiRank = URGENCY_RANK[aiOutput.urgency];
  const ruleRank = URGENCY_RANK[safetyEval.minimumUrgency];

  let finalUrgency: ScreeningUrgency =
    ruleRank > aiRank ? safetyEval.minimumUrgency : aiOutput.urgency;

  const safetyOverrideApplied = ruleRank > aiRank;

  const mergedRedFlags = Array.from(
    new Set([...safetyEval.triggeredRedFlags, ...aiOutput.red_flags])
  );

  // Rule 4: Inadequate or missing images must never produce reassuring claims
  const imageQuality =
    imageCount === 0 ? 'unable_to_assess' : aiOutput.image_quality;

  let finalNextStep = aiOutput.next_step;
  if (finalUrgency === 'emergency') {
    finalNextStep =
      'Seek immediate emergency eye care now at a 24/7 eye hospital or emergency department. ' +
      (safetyEval.triggeredRedFlags.some((f) => f.toLowerCase().includes('chemical'))
        ? 'If chemical exposure occurred, flush the eye continuously with clean water or sterile saline for 15–20 minutes right away. '
        : '') +
      'Do not drive yourself if your vision is affected, and do not rub or apply pressure to the eye.';
  } else if (finalUrgency === 'same_day' && safetyOverrideApplied) {
    finalNextStep =
      'Arrange a same-day in-person assessment with an optometrist or ophthalmologist. Remove contact lenses immediately if applicable and avoid unprescribed eye drops.';
  } else if (
    (imageQuality === 'poor' || imageQuality === 'unable_to_assess') &&
    finalUrgency === 'routine'
  ) {
    finalUrgency = 'uncertain';
    finalNextStep =
      'Because no clear photograph was available for visual inspection, an in-person optometrist or ophthalmologist exam is recommended to evaluate your eye safely.';
  }

  const mandatoryGuidance = [
    'Do not apply leftover prescription drops, steroid drops, or unverified home remedies without clinician evaluation.',
    'Seek urgent or emergency care immediately if severe pain, sudden vision loss, flashes, or worsening light sensitivity occur.',
  ];

  const mergedGuidance = Array.from(
    new Set([...aiOutput.general_safety_guidance, ...mandatoryGuidance])
  ).slice(0, 8);

  const limitationsSuffix =
    imageQuality !== 'adequate'
      ? ' Smartphone photo quality or absence of images limits surface inspection; only an in-person slit-lamp exam can evaluate corneal or internal eye health.'
      : ' Smartphone photographs cannot measure eye pressure, inspect the retina, or rule out corneal or internal eye disease.';

  const limitations = aiOutput.limitations.includes('slit-lamp')
    ? aiOutput.limitations
    : `${aiOutput.limitations}${limitationsSuffix}`.trim();

  return {
    urgency: finalUrgency,
    reported_symptoms: aiOutput.reported_symptoms,
    visible_observations:
      imageCount === 0
        ? [
            'No photographs were submitted with this screening. Assessment is based solely on symptom history and safety rules.',
          ]
        : aiOutput.visible_observations,
    image_quality: imageQuality,
    red_flags: mergedRedFlags,
    next_step: finalNextStep,
    general_safety_guidance: mergedGuidance,
    clinician_review_required: true,
    limitations,
    ruleset_version: safetyEval.rulesetVersion,
    provisional_ruleset_notice: safetyEval.provisionalNotice,
    safety_override_applied: safetyOverrideApplied,
    deterministic_urgency: safetyEval.minimumUrgency,
    ai_suggested_urgency: aiOutput.urgency,
  };
}
