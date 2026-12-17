import express from 'express';
import { z } from 'zod';
import {
  MapsPlatformError,
  searchEyeClinics,
} from '../services/mapsPlatformService.ts';

const router = express.Router();

const RATE_WINDOW_MS = 5 * 60 * 1000;
const RATE_MAX_REQUESTS = 40;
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

const clinicSearchRequestSchema = z
  .object({
    lat: z.number().min(-90).max(90).optional(),
    lng: z.number().min(-180).max(180).optional(),
    locationQuery: z.string().trim().max(120).optional(),
    category: z
      .enum(['all', 'eye_hospital', 'ophthalmology', 'optometry'])
      .default('all'),
    openNow: z.boolean().optional(),
  })
  .refine(
    (data) =>
      (typeof data.lat === 'number' && typeof data.lng === 'number') ||
      Boolean(data.locationQuery && data.locationQuery.length > 0),
    {
      message: 'Provide either coordinates (lat, lng) or a city/pincode locationQuery.',
    }
  );

router.post('/clinics/search', express.json({ limit: '16kb' }), async (req, res) => {
  const limit = checkRateLimit(req.ip || 'unknown');
  if (!limit.allowed) {
    res.setHeader('Retry-After', String(limit.retryAfterSec ?? 60));
    res.status(429).json({
      ok: false,
      error: 'Too many clinic searches in a short period. Please wait a moment.',
      code: 'RATE_LIMITED',
    });
    return;
  }

  const parsed = clinicSearchRequestSchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    res.status(400).json({
      ok: false,
      error: parsed.error.issues[0]?.message ?? 'Invalid clinic search parameters.',
      code: 'VALIDATION_ERROR',
    });
    return;
  }

  try {
    const result = await searchEyeClinics(parsed.data);
    res.status(200).json(result);
  } catch (err) {
    if (err instanceof MapsPlatformError) {
      res.status(err.statusCode).json({
        ok: false,
        error: err.message,
        code: err.code,
      });
      return;
    }

    res.status(502).json({
      ok: false,
      error: 'Unable to search nearby eye-care facilities right now.',
      code: 'CLINIC_SEARCH_FAILED',
    });
  }
});

export default router;
