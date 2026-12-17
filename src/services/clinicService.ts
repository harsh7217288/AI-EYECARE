import { ClinicCategoryFilter, ClinicSearchResponse } from '../types/eyecare';

export interface ClinicSearchParams {
  lat?: number;
  lng?: number;
  locationQuery?: string;
  category: ClinicCategoryFilter;
  openNow?: boolean;
}

export class ClinicServiceError extends Error {
  statusCode: number;
  code: string;
  isNetworkError: boolean;

  constructor(
    message: string,
    statusCode: number,
    code: string,
    isNetworkError = false
  ) {
    super(message);
    this.name = 'ClinicServiceError';
    this.statusCode = statusCode;
    this.code = code;
    this.isNetworkError = isNetworkError;
  }
}

export function buildClinicSearchKey(params: ClinicSearchParams): string {
  return JSON.stringify({
    lat: typeof params.lat === 'number' ? Number(params.lat.toFixed(4)) : undefined,
    lng: typeof params.lng === 'number' ? Number(params.lng.toFixed(4)) : undefined,
    q: params.locationQuery?.trim().toLowerCase() || undefined,
    category: params.category,
    openNow: Boolean(params.openNow),
  });
}

export async function fetchEyeClinics(
  params: ClinicSearchParams,
  signal?: AbortSignal
): Promise<ClinicSearchResponse> {
  let response: Response;
  try {
    response = await fetch('/api/clinics/search', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(params),
      signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err;
    }
    throw new ClinicServiceError(
      'Network connection interrupted while searching for clinics. Check your internet connection and retry.',
      0,
      'NETWORK_ERROR',
      true
    );
  }

  let payload: unknown = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  const parsed = payload as {
    ok?: boolean;
    error?: string;
    code?: string;
  } | null;

  if (!response.ok || !parsed?.ok) {
    const code = parsed?.code || `HTTP_${response.status}`;
    const message =
      parsed?.error || 'Unable to load nearby eye-care facilities right now.';

    if (
      response.status === 429 &&
      (code === 'QUOTA_EXCEEDED' || message.includes('RESOURCE_EXHAUSTED'))
    ) {
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
      }
    }

    throw new ClinicServiceError(message, response.status, code, false);
  }

  return payload as ClinicSearchResponse;
}
