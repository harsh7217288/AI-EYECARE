import express from 'express';
import multer from 'multer';
import {
  enforceSafetyRulesOnAiResult,
  evaluateDeterministicSafetyRules,
} from '../rules/safetyRulesEngine.ts';
import {
  runGeminiMultimodalScreening,
  ScreeningServiceError,
} from '../services/geminiScreeningService.ts';
import {
  MAX_IMAGE_BYTES,
  screeningRequestSchema,
  validateImageBuffers,
  type InMemoryImageFile,
} from '../validation/screeningSchema.ts';

const router = express.Router();

// Memory-only storage: avoids disk temp files and guarantees images are garbage-collected after response
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_IMAGE_BYTES,
    files: 3,
    fields: 12,
    fieldSize: 32 * 1024,
  },
});

// Simple sliding-window in-memory rate limiter (15 requests per 5 minutes per client IP)
const RATE_WINDOW_MS = 5 * 60 * 1000;
const RATE_MAX_REQUESTS = 15;
const requestLogByIp = new Map<string, number[]>();

function checkRateLimit(ip: string): { allowed: boolean; retryAfterSec?: number } {
  const now = Date.now();
  const windowStart = now - RATE_WINDOW_MS;
  const timestamps = (requestLogByIp.get(ip) ?? []).filter((t) => t > windowStart);

  if (timestamps.length >= RATE_MAX_REQUESTS) {
    const oldest = timestamps[0] ?? now;
    const retryAfterSec = Math.max(1, Math.ceil((oldest + RATE_WINDOW_MS - now) / 1000));
    requestLogByIp.set(ip, timestamps);
    return { allowed: false, retryAfterSec };
  }

  timestamps.push(now);
  requestLogByIp.set(ip, timestamps);
  return { allowed: true };
}

function parseJsonArrayField(raw: unknown): unknown {
  if (Array.isArray(raw)) return raw;
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (!trimmed) return [];
    try {
      return JSON.parse(trimmed);
    } catch {
      return trimmed;
    }
  }
  return [];
}

router.post(
  '/eye-screening',
  (req, res, next) => {
    const clientIp = req.ip || 'unknown';
    const limit = checkRateLimit(clientIp);
    if (!limit.allowed) {
      res.setHeader('Retry-After', String(limit.retryAfterSec ?? 60));
      res.status(429).json({
        error: 'Too many screening requests. Please wait a moment and try again.',
        code: 'RATE_LIMITED',
      });
      return;
    }
    next();
  },
  (req, res, next) => {
    upload.fields([
      { name: 'leftEye', maxCount: 1 },
      { name: 'rightEye', maxCount: 1 },
      { name: 'additional', maxCount: 1 },
    ])(req, res, (err) => {
      if (err) {
        if (err instanceof multer.MulterError) {
          const message =
            err.code === 'LIMIT_FILE_SIZE'
              ? 'Uploaded photograph exceeds the 10 MB size limit.'
              : 'Invalid upload payload. Maximum 3 photographs allowed.';
          res.status(400).json({ error: message, code: 'UPLOAD_VALIDATION_ERROR' });
          return;
        }
        res.status(400).json({ error: 'Failed to parse multipart upload.', code: 'UPLOAD_ERROR' });
        return;
      }
      next();
    });
  },
  async (req, res) => {
    const uploadedFilesMap = (req.files ?? {}) as Record<string, Express.Multer.File[]>;
    const inMemoryImages: InMemoryImageFile[] = [];

    for (const slot of ['leftEye', 'rightEye', 'additional']) {
      const file = uploadedFilesMap[slot]?.[0];
      if (file) {
        inMemoryImages.push({
          slot,
          mimeType: file.mimetype,
          buffer: file.buffer,
          sizeBytes: file.size,
        });
      }
    }

    try {
      // 1. Validate request payload schema
      const rawBody = req.body ?? {};
      const parsedPayload = screeningRequestSchema.safeParse({
        symptoms: parseJsonArrayField(rawBody.symptoms),
        affectedEye: rawBody.affectedEye,
        duration: rawBody.duration,
        riskFactors: parseJsonArrayField(rawBody.riskFactors),
        patientAge: rawBody.patientAge,
        contactLensUsage: rawBody.contactLensUsage || 'none',
        notes: typeof rawBody.notes === 'string' ? rawBody.notes : '',
        consentConfirmed:
          rawBody.consentConfirmed === true || rawBody.consentConfirmed === 'true',
      });

      if (!parsedPayload.success) {
        res.status(400).json({
          error:
            parsedPayload.error.issues[0]?.message ??
            'Invalid screening inputs provided.',
          code: 'VALIDATION_ERROR',
        });
        return;
      }

      // 2. Validate uploaded image buffers (MIME + size + magic bytes)
      const imageCheck = validateImageBuffers(inMemoryImages);
      if (!imageCheck.ok) {
        res.status(400).json({
          error: imageCheck.error,
          code: 'IMAGE_VALIDATION_ERROR',
        });
        return;
      }

      // 3. Evaluate deterministic safety rules BEFORE calling Gemini
      const safetyEval = evaluateDeterministicSafetyRules(parsedPayload.data);

      // 4. Call Gemini multimodal service
      try {
        const aiOutput = await runGeminiMultimodalScreening(
          parsedPayload.data,
          inMemoryImages
        );

        // 5. Enforce safety precedence & medical guardrails over AI output
        const finalReport = enforceSafetyRulesOnAiResult(
          aiOutput,
          safetyEval,
          inMemoryImages.length
        );

        res.status(200).json({
          ok: true,
          report: finalReport,
        });
      } catch (err) {
        // Propagate real error while returning deterministic safety warnings so patient never loses critical red-flag alerts
        const serviceErr =
          err instanceof ScreeningServiceError
            ? err
            : new ScreeningServiceError(
                'Screening analysis could not be completed.',
                502,
                'SCREENING_FAILED'
              );

        res.status(serviceErr.statusCode).json({
          ok: false,
          error: serviceErr.message,
          code: serviceErr.code,
          safetyFallback: {
            minimumUrgency: safetyEval.minimumUrgency,
            triggeredRedFlags: safetyEval.triggeredRedFlags,
            sameDayReasons: safetyEval.sameDayReasons,
            rulesetVersion: safetyEval.rulesetVersion,
            provisionalNotice: safetyEval.provisionalNotice,
          },
        });
      }
    } finally {
      // Explicitly zero out buffer references immediately after processing
      for (const img of inMemoryImages) {
        img.buffer.fill(0);
      }
    }
  }
);

export default router;
