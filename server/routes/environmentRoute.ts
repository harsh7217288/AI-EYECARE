import express from 'express';
import { z } from 'zod';
import {
  fetchEnvironmentContext,
  MapsPlatformError,
} from '../services/mapsPlatformService.ts';

const router = express.Router();

const RATE_WINDOW_MS = 5 * 60 * 1000;
const RATE_MAX_REQUESTS = 30;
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

const environmentQuerySchema = z.object({
  lat: z.coerce.number().min(-90).max(90).optional(),
  lng: z.coerce.number().min(-180).max(180).optional(),
  locationQuery: z.string().trim().max(120).optional(),
});

router.get('/environment', async (req, res) => {
  const limit = checkRateLimit(req.ip || 'unknown');
  if (!limit.allowed) {
    res.setHeader('Retry-After', String(limit.retryAfterSec ?? 60));
    res.status(429).json({
      ok: false,
      error: 'Too many environment context lookups.',
      code: 'RATE_LIMITED',
    });
    return;
  }

  const parsed = environmentQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({
      ok: false,
      error: 'Invalid location query for environmental context.',
      code: 'VALIDATION_ERROR',
    });
    return;
  }

  try {
    const environment = await fetchEnvironmentContext(parsed.data);
    res.status(200).json({ ok: true, environment });
  } catch (err) {
    if (err instanceof MapsPlatformError && err.code === 'QUOTA_EXCEEDED') {
      res.status(429).json({
        ok: false,
        error: err.message,
        code: 'QUOTA_EXCEEDED',
      });
      return;
    }

    res.status(200).json({
      ok: true,
      environment: {
        available: false,
        locationLabel: parsed.data.locationQuery,
        unavailableReason:
          'Live regional UV and air-quality readings are currently unavailable. General environmental guidance applies.',
      },
    });
  }
});

export default router;
