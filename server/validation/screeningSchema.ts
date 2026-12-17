import { z } from 'zod';

export const ALLOWED_SYMPTOMS = [
  'redness',
  'itching',
  'irritation',
  'watering',
  'pain',
  'blurred_vision',
  'light_sensitivity',
  'swelling',
  'foreign_body',
] as const;

export const ALLOWED_AFFECTED_EYES = ['left', 'right', 'both'] as const;

export const ALLOWED_DURATIONS = [
  'started_recently',
  'under_24h',
  '1_to_3_days',
  '4_to_7_days',
  'over_a_week',
] as const;

export const ALLOWED_RISK_FACTORS = [
  'eye_trauma',
  'chemical_exposure',
  'penetrating_object',
  'sudden_vision_change',
  'severe_pain',
  'contact_lens_use',
  'eye_discharge',
  'recent_eye_surgery',
] as const;

export const ALLOWED_CONTACT_LENS_USAGE = ['none', 'occasional', 'daily'] as const;

export const screeningRequestSchema = z.object({
  symptoms: z.array(z.enum(ALLOWED_SYMPTOMS)).default([]),
  affectedEye: z.enum(ALLOWED_AFFECTED_EYES),
  duration: z.enum(ALLOWED_DURATIONS),
  riskFactors: z.array(z.enum(ALLOWED_RISK_FACTORS)).default([]),
  patientAge: z.coerce.number().int().min(1).max(120),
  contactLensUsage: z.enum(ALLOWED_CONTACT_LENS_USAGE).default('none'),
  notes: z.string().trim().max(500).optional().default(''),
  consentConfirmed: z.literal(true, {
    message: 'Explicit patient screening consent is required before analysis.',
  }),
}).refine((data) => data.symptoms.length > 0 || data.riskFactors.length > 0, {
  message: 'At least one symptom or risk factor must be reported.',
  path: ['symptoms'],
});

export type ValidatedScreeningRequest = z.infer<typeof screeningRequestSchema>;

export const geminiOutputSchema = z.object({
  urgency: z.enum(['emergency', 'same_day', 'routine', 'uncertain']),
  reported_symptoms: z.array(z.string().trim().min(1).max(120)).max(20),
  visible_observations: z.array(z.string().trim().min(1).max(240)).max(12),
  image_quality: z.enum(['adequate', 'poor', 'unable_to_assess']),
  red_flags: z.array(z.string().trim().min(1).max(200)).max(12),
  next_step: z.string().trim().min(10).max(600),
  general_safety_guidance: z.array(z.string().trim().min(5).max(260)).min(1).max(10),
  clinician_review_required: z.boolean(),
  limitations: z.string().trim().min(10).max(600),
});

export type GeminiScreeningOutput = z.infer<typeof geminiOutputSchema>;

export const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
]);

export const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB

export function hasValidImageMagicBytes(buffer: Buffer, mimeType: string): boolean {
  if (!buffer || buffer.length < 12) return false;

  if (mimeType === 'image/jpeg') {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }

  if (mimeType === 'image/png') {
    return (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47 &&
      buffer[4] === 0x0d &&
      buffer[5] === 0x0a &&
      buffer[6] === 0x1a &&
      buffer[7] === 0x0a
    );
  }

  if (mimeType === 'image/webp') {
    const riff = buffer.subarray(0, 4).toString('ascii') === 'RIFF';
    const webp = buffer.subarray(8, 12).toString('ascii') === 'WEBP';
    return riff && webp;
  }

  return false;
}

export interface InMemoryImageFile {
  slot: string;
  mimeType: string;
  buffer: Buffer;
  sizeBytes: number;
}

export function validateImageBuffers(
  files: InMemoryImageFile[]
): { ok: true } | { ok: false; error: string } {
  if (files.length > 3) {
    return { ok: false, error: 'Maximum of 3 eye photographs may be submitted per screening.' };
  }

  for (const file of files) {
    if (!ALLOWED_IMAGE_MIME_TYPES.has(file.mimeType)) {
      return {
        ok: false,
        error: 'Unsupported image format. Only JPEG, PNG, and WebP photographs are accepted.',
      };
    }
    if (file.sizeBytes <= 0 || file.sizeBytes > MAX_IMAGE_BYTES) {
      return {
        ok: false,
        error: 'Each uploaded photograph must be non-empty and under 10 MB.',
      };
    }
    if (!hasValidImageMagicBytes(file.buffer, file.mimeType)) {
      return {
        ok: false,
        error: 'One or more uploaded image files appear corrupted or do not match their file type.',
      };
    }
  }

  return { ok: true };
}

const PROHIBITED_PRESCRIPTION_PATTERNS = [
  /\b(prescrib(e|ed|ing)|rx|dosage|mg\b|drops?\s+every\s+\d+\s+hours?)\b/i,
  /\b(ciprofloxacin|moxifloxacin|tobramycin|prednisolone|dexamethasone|azithromycin|acyclovir|ketorolac)\b/i,
];

const PROHIBITED_EXCLUSION_PATTERNS = [
  /\b(rules?\s+out|ruled\s+out|excludes?\s+all|no\s+eye\s+disease|completely\s+healthy|diagnosed\s+with)\b/i,
];

export function sanitizeGuidanceOutput(output: GeminiScreeningOutput): GeminiScreeningOutput {
  const cleanText = (text: string): string => {
    let cleaned = text.trim();
    if (PROHIBITED_PRESCRIPTION_PATTERNS.some((p) => p.test(cleaned))) {
      cleaned =
        'Consult an optometrist or ophthalmologist before using any medicated or prescription eye drops.';
    }
    if (PROHIBITED_EXCLUSION_PATTERNS.some((p) => p.test(cleaned))) {
      cleaned =
        'This screening summary is non-diagnostic and cannot confirm eye health or rule out underlying eye disease.';
    }
    return cleaned;
  };

  return {
    ...output,
    clinician_review_required: true,
    next_step: cleanText(output.next_step),
    limitations: cleanText(output.limitations),
    visible_observations: output.visible_observations.map(cleanText),
    general_safety_guidance: output.general_safety_guidance.map(cleanText),
    red_flags: output.red_flags.map(cleanText),
  };
}
