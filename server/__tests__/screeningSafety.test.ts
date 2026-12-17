import test from 'node:test';
import assert from 'node:assert/strict';
import {
  enforceSafetyRulesOnAiResult,
  evaluateDeterministicSafetyRules,
} from '../rules/safetyRulesEngine.ts';
import {
  geminiOutputSchema,
  sanitizeGuidanceOutput,
  screeningRequestSchema,
  validateImageBuffers,
} from '../validation/screeningSchema.ts';

const baseValidPayload = {
  symptoms: ['irritation'],
  affectedEye: 'left',
  duration: '1_to_3_days',
  riskFactors: [],
  patientAge: 32,
  contactLensUsage: 'none',
  notes: '',
  consentConfirmed: true as const,
};

const baseAiRoutineOutput = {
  urgency: 'routine' as const,
  reported_symptoms: ['Irritation or dryness'],
  visible_observations: ['Mild tear film sheen noted in natural lighting.'],
  image_quality: 'adequate' as const,
  red_flags: [],
  next_step: 'Schedule a routine optometrist exam within 1 to 2 weeks.',
  general_safety_guidance: [
    'Avoid rubbing the eye.',
    'Rest eyes periodically during screen work.',
  ],
  clinician_review_required: true,
  limitations: 'Smartphone photos cannot inspect corneal layers or intraocular pressure.',
};

test('Scenario 1: Mild irritation without warning signs stays routine with adequate image', () => {
  const input = screeningRequestSchema.parse(baseValidPayload);
  const evalResult = evaluateDeterministicSafetyRules(input);
  const finalReport = enforceSafetyRulesOnAiResult(baseAiRoutineOutput, evalResult, 1);

  assert.equal(finalReport.urgency, 'routine');
  assert.equal(finalReport.safety_override_applied, false);
  assert.equal(finalReport.clinician_review_required, true);
});

test('Scenario 2: Eye redness without critical flags evaluates safely without diagnosis', () => {
  const input = screeningRequestSchema.parse({
    ...baseValidPayload,
    symptoms: ['redness'],
  });
  const evalResult = evaluateDeterministicSafetyRules(input);
  const finalReport = enforceSafetyRulesOnAiResult(
    {
      ...baseAiRoutineOutput,
      reported_symptoms: ['Redness'],
      visible_observations: ['Mild conjunctival redness along exposed sclera.'],
    },
    evalResult,
    1
  );

  assert.equal(finalReport.urgency, 'routine');
  assert.ok(!/diagnos|conjunctivitis|ruled out/i.test(finalReport.next_step));
});

test('Scenario 3: Sudden visual change overrides lenient AI routine output to emergency', () => {
  const input = screeningRequestSchema.parse({
    ...baseValidPayload,
    symptoms: ['blurred_vision'],
    riskFactors: ['sudden_vision_change'],
  });
  const evalResult = evaluateDeterministicSafetyRules(input);
  const finalReport = enforceSafetyRulesOnAiResult(baseAiRoutineOutput, evalResult, 1);

  assert.equal(finalReport.urgency, 'emergency');
  assert.equal(finalReport.safety_override_applied, true);
  assert.ok(finalReport.red_flags.some((f) => /sudden vision/i.test(f)));
});

test('Scenario 4: Chemical exposure forces emergency escalation and irrigation instruction', () => {
  const input = screeningRequestSchema.parse({
    ...baseValidPayload,
    symptoms: ['pain', 'watering'],
    riskFactors: ['chemical_exposure'],
  });
  const evalResult = evaluateDeterministicSafetyRules(input);
  const finalReport = enforceSafetyRulesOnAiResult(baseAiRoutineOutput, evalResult, 0);

  assert.equal(finalReport.urgency, 'emergency');
  assert.equal(finalReport.safety_override_applied, true);
  assert.ok(/flush|irrigation/i.test(finalReport.next_step));
});

test('Scenario 5: Serious eye trauma / penetrating object overrides AI output to emergency', () => {
  const input = screeningRequestSchema.parse({
    ...baseValidPayload,
    symptoms: ['pain'],
    riskFactors: ['eye_trauma', 'penetrating_object'],
  });
  const evalResult = evaluateDeterministicSafetyRules(input);
  const finalReport = enforceSafetyRulesOnAiResult(baseAiRoutineOutput, evalResult, 1);

  assert.equal(finalReport.urgency, 'emergency');
  assert.equal(finalReport.safety_override_applied, true);
  assert.ok(finalReport.red_flags.length >= 2);
});

test('Scenario 6: Poor-quality photograph must never be used to reassure patient as routine', () => {
  const input = screeningRequestSchema.parse(baseValidPayload);
  const evalResult = evaluateDeterministicSafetyRules(input);
  const finalReport = enforceSafetyRulesOnAiResult(
    {
      ...baseAiRoutineOutput,
      image_quality: 'poor',
      urgency: 'routine',
    },
    evalResult,
    1
  );

  assert.equal(finalReport.image_quality, 'poor');
  assert.equal(finalReport.urgency, 'uncertain');
  assert.ok(/in-person/i.test(finalReport.next_step));
});

test('Scenario 7: Missing photograph marks unable_to_assess and avoids reassurance', () => {
  const input = screeningRequestSchema.parse(baseValidPayload);
  const evalResult = evaluateDeterministicSafetyRules(input);
  const finalReport = enforceSafetyRulesOnAiResult(baseAiRoutineOutput, evalResult, 0);

  assert.equal(finalReport.image_quality, 'unable_to_assess');
  assert.equal(finalReport.urgency, 'uncertain');
  assert.ok(/No photographs were submitted/i.test(finalReport.visible_observations[0]));
});

test('Scenario 8: Both eyes affected with contact lenses + redness escalates to same_day', () => {
  const input = screeningRequestSchema.parse({
    ...baseValidPayload,
    affectedEye: 'both',
    symptoms: ['redness', 'light_sensitivity'],
    contactLensUsage: 'daily',
  });
  const evalResult = evaluateDeterministicSafetyRules(input);
  const finalReport = enforceSafetyRulesOnAiResult(baseAiRoutineOutput, evalResult, 2);

  assert.equal(finalReport.urgency, 'same_day');
  assert.equal(finalReport.safety_override_applied, true);
});

test('Scenario 9 & 10: Invalid Gemini output schema is rejected and medication/exclusion claims are sanitized', () => {
  const badParsed = geminiOutputSchema.safeParse({
    urgency: 'healthy',
    reported_symptoms: [],
  });
  assert.equal(badParsed.success, false);

  const sanitized = sanitizeGuidanceOutput({
    ...baseAiRoutineOutput,
    next_step: 'Prescribe ciprofloxacin drops every 4 hours for infection.',
    limitations: 'This scan rules out all eye disease and shows completely healthy eyes.',
  });

  assert.ok(!/ciprofloxacin|prescribe/i.test(sanitized.next_step));
  assert.ok(!/rules out all|completely healthy/i.test(sanitized.limitations));
});

test('Validation: Rejects missing consent and invalid/spoofed image buffers', () => {
  const noConsent = screeningRequestSchema.safeParse({
    ...baseValidPayload,
    consentConfirmed: false,
  });
  assert.equal(noConsent.success, false);

  const fakeJpeg = Buffer.from('not-a-real-jpeg-file-contents', 'utf-8');
  const imageCheck = validateImageBuffers([
    {
      slot: 'leftEye',
      mimeType: 'image/jpeg',
      buffer: fakeJpeg,
      sizeBytes: fakeJpeg.length,
    },
  ]);
  assert.equal(imageCheck.ok, false);

  // Valid PNG header passes magic-byte validation
  const validPng = Buffer.from([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
  ]);
  const pngCheck = validateImageBuffers([
    {
      slot: 'leftEye',
      mimeType: 'image/png',
      buffer: validPng,
      sizeBytes: validPng.length,
    },
  ]);
  assert.equal(pngCheck.ok, true);
});
