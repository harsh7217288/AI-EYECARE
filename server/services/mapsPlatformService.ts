import type {
  ClinicCategoryFilter,
  ClinicResult,
  ClinicSearchResponse,
  EnvironmentContextData,
} from '../../src/types/eyecare.ts';

const SOLUTION_ID = 'gmp_mcp_codeassist_v1_aistudio';
const API_TIMEOUT_MS = 10_000;

const PLACES_FIELD_MASK = [
  'places.id',
  'places.displayName',
  'places.formattedAddress',
  'places.shortFormattedAddress',
  'places.location',
  'places.googleMapsUri',
  'places.googleMapsLinks',
  'places.nationalPhoneNumber',
  'places.internationalPhoneNumber',
  'places.rating',
  'places.userRatingCount',
  'places.currentOpeningHours',
  'places.businessStatus',
  'places.primaryTypeDisplayName',
  'places.types',
  'places.websiteUri',
].join(',');

export class MapsPlatformError extends Error {
  statusCode: number;
  code: string;

  constructor(message: string, statusCode: number, code: string) {
    super(message);
    this.name = 'MapsPlatformError';
    this.statusCode = statusCode;
    this.code = code;
  }
}

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

const geocodeCache = new Map<string, CacheEntry<{ lat: number; lng: number; formattedAddress: string } | null>>();
const clinicSearchCache = new Map<string, CacheEntry<ClinicSearchResponse>>();
const environmentCache = new Map<string, CacheEntry<EnvironmentContextData>>();

function getCached<T>(cache: Map<string, CacheEntry<T>>, key: string): T | undefined {
  const entry = cache.get(key);
  if (!entry) return undefined;
  if (Date.now() > entry.expiresAt) {
    cache.delete(key);
    return undefined;
  }
  return entry.value;
}

function setCached<T>(cache: Map<string, CacheEntry<T>>, key: string, value: T, ttlMs: number): void {
  if (cache.size > 150) {
    const oldestKey = cache.keys().next().value;
    if (oldestKey) cache.delete(oldestKey);
  }
  cache.set(key, { value, expiresAt: Date.now() + ttlMs });
}

export function clearMapsCachesForTests(): void {
  geocodeCache.clear();
  clinicSearchCache.clear();
  environmentCache.clear();
}

export function getMapsServerApiKey(): string {
  const key = (
    process.env.GOOGLE_MAPS_SERVER_API_KEY ||
    process.env.VITE_GOOGLE_MAPS_API_KEY ||
    ''
  ).trim();

  if (
    !key ||
    key === 'MY_GOOGLE_MAPS_API_KEY' ||
    key === 'YOUR_API_KEY'
  ) {
    throw new MapsPlatformError(
      'Location services are not configured on this server yet.',
      503,
      'MAPS_NOT_CONFIGURED'
    );
  }
  return key;
}

export function calculateHaversineKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}

export function buildCategoryTextQuery(category: ClinicCategoryFilter): string {
  switch (category) {
    case 'eye_hospital':
      return 'eye hospital';
    case 'ophthalmology':
      return 'ophthalmology clinic ophthalmologist';
    case 'optometry':
      return 'optometry clinic optometrist';
    default:
      return 'eye hospital ophthalmology clinic optometrist';
  }
}

export interface RawGooglePlace {
  id?: string;
  displayName?: { text?: string };
  formattedAddress?: string;
  shortFormattedAddress?: string;
  location?: { latitude?: number; longitude?: number };
  googleMapsUri?: string;
  googleMapsLinks?: { directionsUri?: string; placeUri?: string };
  nationalPhoneNumber?: string;
  internationalPhoneNumber?: string;
  rating?: number;
  userRatingCount?: number;
  currentOpeningHours?: {
    openNow?: boolean;
    weekdayDescriptions?: string[];
  };
  businessStatus?: string;
  primaryTypeDisplayName?: { text?: string };
  types?: string[];
  websiteUri?: string;
}

export function inferEyeCareCategoryLabel(place: RawGooglePlace): string {
  if (place.primaryTypeDisplayName?.text) {
    return place.primaryTypeDisplayName.text;
  }
  const lowerName = (place.displayName?.text ?? '').toLowerCase();
  if (lowerName.includes('hospital') || lowerName.includes('institute')) {
    return 'Eye Hospital';
  }
  if (lowerName.includes('ophthalm')) {
    return 'Ophthalmology Clinic';
  }
  if (lowerName.includes('optom') || lowerName.includes('optical')) {
    return 'Optometry Clinic';
  }
  if (place.types?.includes('hospital')) return 'Hospital';
  if (place.types?.includes('doctor')) return 'Eye Care Clinic';
  return 'Eye Care Facility';
}

export function mapGooglePlaceToClinicResult(
  place: RawGooglePlace,
  origin?: { lat: number; lng: number }
): ClinicResult | null {
  const id = place.id?.trim();
  const name = place.displayName?.text?.trim();
  const address = (place.formattedAddress || place.shortFormattedAddress || '').trim();

  if (!id || !name || !address) {
    return null;
  }

  const lat =
    typeof place.location?.latitude === 'number' ? place.location.latitude : undefined;
  const lng =
    typeof place.location?.longitude === 'number' ? place.location.longitude : undefined;

  const approximateDistanceKm =
    origin && typeof lat === 'number' && typeof lng === 'number'
      ? calculateHaversineKm(origin.lat, origin.lng, lat, lng)
      : undefined;

  const directionsUri =
    place.googleMapsLinks?.directionsUri ||
    place.googleMapsUri ||
    `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(address)}&destination_place_id=${encodeURIComponent(id)}`;

  const phone = place.nationalPhoneNumber || place.internationalPhoneNumber;

  const openNow =
    place.currentOpeningHours && typeof place.currentOpeningHours.openNow === 'boolean'
      ? place.currentOpeningHours.openNow
      : undefined;

  const weekdayDescriptions = Array.isArray(place.currentOpeningHours?.weekdayDescriptions)
    ? place.currentOpeningHours.weekdayDescriptions
    : undefined;

  return {
    id,
    name,
    categoryLabel: inferEyeCareCategoryLabel(place),
    address,
    shortAddress: place.shortFormattedAddress?.trim() || undefined,
    lat,
    lng,
    approximateDistanceKm,
    phone: phone?.trim() || undefined,
    rating: typeof place.rating === 'number' ? place.rating : undefined,
    userRatingCount:
      typeof place.userRatingCount === 'number' ? place.userRatingCount : undefined,
    openNow,
    weekdayDescriptions,
    businessStatus: place.businessStatus,
    websiteUri: place.websiteUri?.trim() || undefined,
    directionsUri,
    googleMapsUri: place.googleMapsUri?.trim() || undefined,
  };
}

function isQuotaErrorResponse(status: number, bodyText: string): boolean {
  return (
    status === 429 ||
    bodyText.includes('RESOURCE_EXHAUSTED') ||
    bodyText.includes('RATE_LIMIT_EXCEEDED')
  );
}

async function fetchWithTimeout(url: string, init: RequestInit): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), API_TIMEOUT_MS);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

export async function geocodeAddressQuery(
  query: string,
  apiKey: string
): Promise<{ lat: number; lng: number; formattedAddress: string } | null> {
  const normalized = query.trim();
  if (!normalized) return null;

  const cacheKey = normalized.toLowerCase();
  const cached = getCached(geocodeCache, cacheKey);
  if (cached !== undefined) return cached;

  const encoded = encodeURIComponent(normalized);
  const url = `https://geocode.googleapis.com/v4/geocode/address/${encoded}`;

  const response = await fetchWithTimeout(url, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-Api-Key': apiKey,
      'X-Goog-FieldMask': 'results.placeId,results.location,results.formattedAddress',
      'X-Goog-Maps-Solution-ID': SOLUTION_ID,
    },
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    if (isQuotaErrorResponse(response.status, errText)) {
      throw new MapsPlatformError(
        'Daily location lookup quota has been reached.',
        429,
        'QUOTA_EXCEEDED'
      );
    }
    // Non-quota geocoding failure (e.g. API disabled or invalid address) lets caller fall back cleanly
    return null;
  }

  const data = (await response.json()) as {
    results?: Array<{
      location?: { latitude?: number; longitude?: number };
      formattedAddress?: string;
    }>;
  };

  const first = data.results?.[0];
  if (
    !first?.location ||
    typeof first.location.latitude !== 'number' ||
    typeof first.location.longitude !== 'number'
  ) {
    setCached(geocodeCache, cacheKey, null, 10 * 60 * 1000);
    return null;
  }

  const result = {
    lat: first.location.latitude,
    lng: first.location.longitude,
    formattedAddress: first.formattedAddress || normalized,
  };
  setCached(geocodeCache, cacheKey, result, 15 * 60 * 1000);
  return result;
}

export interface ClinicSearchInput {
  lat?: number;
  lng?: number;
  locationQuery?: string;
  category: ClinicCategoryFilter;
  openNow?: boolean;
}

export async function searchEyeClinics(
  input: ClinicSearchInput
): Promise<ClinicSearchResponse> {
  const apiKey = getMapsServerApiKey();
  const hasCoords = typeof input.lat === 'number' && typeof input.lng === 'number';
  const trimmedLocation = input.locationQuery?.trim() ?? '';

  if (!hasCoords && !trimmedLocation) {
    throw new MapsPlatformError(
      'Please allow device location or enter a city or pincode to search.',
      400,
      'MISSING_LOCATION'
    );
  }

  const cacheKey = JSON.stringify({
    lat: hasCoords ? Number(input.lat!.toFixed(3)) : undefined,
    lng: hasCoords ? Number(input.lng!.toFixed(3)) : undefined,
    q: !hasCoords ? trimmedLocation.toLowerCase() : undefined,
    category: input.category,
    openNow: Boolean(input.openNow),
  });

  const cached = getCached(clinicSearchCache, cacheKey);
  if (cached) return cached;

  let origin: { lat: number; lng: number; label?: string; source: 'device_gps' | 'geocoded_query' } | undefined;

  if (hasCoords) {
    origin = {
      lat: input.lat!,
      lng: input.lng!,
      source: 'device_gps',
    };
  } else if (trimmedLocation) {
    const geocoded = await geocodeAddressQuery(trimmedLocation, apiKey);
    if (geocoded) {
      origin = {
        lat: geocoded.lat,
        lng: geocoded.lng,
        label: geocoded.formattedAddress,
        source: 'geocoded_query',
      };
    }
  }

  const baseCategoryQuery = buildCategoryTextQuery(input.category);
  // Note: Places API Text Search ignores locationBias if textQuery contains a location string.
  // When origin coordinates exist (GPS or geocoded), omit location text so locationBias applies cleanly;
  // when geocoding wasn't available, include the manual location string directly in textQuery.
  const textQuery = origin
    ? baseCategoryQuery
    : `${baseCategoryQuery} in ${trimmedLocation}`;

  const body: Record<string, unknown> = {
    textQuery,
    pageSize: 15,
    languageCode: 'en',
  };

  if (input.openNow) {
    body.openNow = true;
  }

  if (origin) {
    body.locationBias = {
      circle: {
        center: {
          latitude: origin.lat,
          longitude: origin.lng,
        },
        radius: 20000.0,
      },
    };
  }

  const response = await fetchWithTimeout('https://places.googleapis.com/v1/places:searchText', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-Api-Key': apiKey,
      'X-Goog-FieldMask': PLACES_FIELD_MASK,
      'X-Goog-Maps-Solution-ID': SOLUTION_ID,
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    if (isQuotaErrorResponse(response.status, errText)) {
      throw new MapsPlatformError(
        'Nearby clinic search temporarily exceeded the Google Maps Platform quota.',
        429,
        'QUOTA_EXCEEDED'
      );
    }
    if (response.status === 400 || response.status === 403) {
      throw new MapsPlatformError(
        'Places search request could not be completed by Google Maps Platform.',
        response.status,
        'PLACES_REQUEST_REJECTED'
      );
    }
    throw new MapsPlatformError(
      'Unable to reach the eye-clinic directory right now. Please try again.',
      502,
      'PLACES_UPSTREAM_ERROR'
    );
  }

  const payload = (await response.json()) as { places?: RawGooglePlace[] };
  const rawPlaces = Array.isArray(payload.places) ? payload.places : [];

  const clinics = rawPlaces
    .map((p) => mapGooglePlaceToClinicResult(p, origin))
    .filter((c): c is ClinicResult => c !== null)
    .sort((a, b) => {
      if (
        typeof a.approximateDistanceKm === 'number' &&
        typeof b.approximateDistanceKm === 'number'
      ) {
        return a.approximateDistanceKm - b.approximateDistanceKm;
      }
      return 0;
    });

  const result: ClinicSearchResponse = {
    ok: true,
    clinics,
    searchOrigin: origin,
    category: input.category,
    queryLabel: origin?.label || trimmedLocation || 'Current location',
  };

  setCached(clinicSearchCache, cacheKey, result, 5 * 60 * 1000);
  return result;
}

export async function fetchEnvironmentContext(input: {
  lat?: number;
  lng?: number;
  locationQuery?: string;
}): Promise<EnvironmentContextData> {
  const apiKey = getMapsServerApiKey();

  let lat = input.lat;
  let lng = input.lng;
  let locationLabel = input.locationQuery?.trim() || undefined;

  if (typeof lat !== 'number' || typeof lng !== 'number') {
    if (!locationLabel) {
      return {
        available: false,
        unavailableReason: 'Add your city or pincode to view regional weather and air-quality context.',
      };
    }

    const geocoded = await geocodeAddressQuery(locationLabel, apiKey);
    if (!geocoded) {
      return {
        available: false,
        locationLabel,
        unavailableReason:
          'Live regional UV and air-quality readings are currently unavailable for this location. General environmental eye-care guidance applies.',
      };
    }
    lat = geocoded.lat;
    lng = geocoded.lng;
    locationLabel = geocoded.formattedAddress;
  }

  const cacheKey = `${lat.toFixed(2)},${lng.toFixed(2)}`;
  const cached = getCached(environmentCache, cacheKey);
  if (cached) return cached;

  const weatherUrl = new URL('https://weather.googleapis.com/v1/currentConditions:lookup');
  weatherUrl.searchParams.append('key', apiKey);
  weatherUrl.searchParams.append('location.latitude', String(lat));
  weatherUrl.searchParams.append('location.longitude', String(lng));

  const airQualityUrl = `https://airquality.googleapis.com/v1/currentConditions:lookup?key=${encodeURIComponent(
    apiKey
  )}`;

  const [weatherRes, aqRes] = await Promise.allSettled([
    fetchWithTimeout(weatherUrl.toString(), {
      method: 'GET',
      headers: {
        'X-Goog-Maps-Solution-ID': SOLUTION_ID,
      },
    }),
    fetchWithTimeout(airQualityUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Maps-Solution-ID': SOLUTION_ID,
      },
      body: JSON.stringify({
        universalAqi: true,
        location: { latitude: lat, longitude: lng },
        extraComputations: [
          'HEALTH_RECOMMENDATIONS',
          'DOMINANT_POLLUTANT_CONCENTRATION',
          'POLLUTANT_CONCENTRATION',
        ],
        languageCode: 'en',
      }),
    }),
  ]);

  let weatherData: EnvironmentContextData['weather'] = { available: false };
  let airQualityData: EnvironmentContextData['airQuality'] = { available: false };

  if (weatherRes.status === 'fulfilled') {
    if (weatherRes.value.ok) {
      const json = (await weatherRes.value.json()) as {
        uvIndex?: number;
        relativeHumidity?: number;
        weatherCondition?: { description?: { text?: string } };
        wind?: { speed?: { value?: number } };
        visibility?: { distance?: number };
      };
      weatherData = {
        available: true,
        uvIndex: typeof json.uvIndex === 'number' ? json.uvIndex : undefined,
        relativeHumidity:
          typeof json.relativeHumidity === 'number' ? json.relativeHumidity : undefined,
        conditionText: json.weatherCondition?.description?.text,
        windSpeedKmh:
          typeof json.wind?.speed?.value === 'number' ? json.wind.speed.value : undefined,
        visibilityKm:
          typeof json.visibility?.distance === 'number' ? json.visibility.distance : undefined,
      };
    } else {
      const text = await weatherRes.value.text().catch(() => '');
      if (isQuotaErrorResponse(weatherRes.value.status, text)) {
        throw new MapsPlatformError(
          'Environmental weather quota reached.',
          429,
          'QUOTA_EXCEEDED'
        );
      }
    }
  }

  if (aqRes.status === 'fulfilled') {
    if (aqRes.value.ok) {
      const json = (await aqRes.value.json()) as {
        indexes?: Array<{
          code?: string;
          aqi?: number;
          category?: string;
          dominantPollutant?: string;
        }>;
        pollutants?: Array<{
          code?: string;
          concentration?: { value?: number };
        }>;
        healthRecommendations?: { generalPopulation?: string };
      };
      const uaqi =
        json.indexes?.find((i) => i.code === 'uaqi') || json.indexes?.[0];
      const pm25 = json.pollutants?.find((p) => p.code === 'pm25')?.concentration?.value;
      const pm10 = json.pollutants?.find((p) => p.code === 'pm10')?.concentration?.value;

      if (uaqi) {
        airQualityData = {
          available: true,
          uaqi: typeof uaqi.aqi === 'number' ? uaqi.aqi : undefined,
          category: uaqi.category,
          dominantPollutant: uaqi.dominantPollutant,
          pm25: typeof pm25 === 'number' ? Math.round(pm25 * 10) / 10 : undefined,
          pm10: typeof pm10 === 'number' ? Math.round(pm10 * 10) / 10 : undefined,
          generalRecommendation: json.healthRecommendations?.generalPopulation,
        };
      }
    } else {
      const text = await aqRes.value.text().catch(() => '');
      if (isQuotaErrorResponse(aqRes.value.status, text)) {
        throw new MapsPlatformError(
          'Environmental air-quality quota reached.',
          429,
          'QUOTA_EXCEEDED'
        );
      }
    }
  }

  const anyAvailable = Boolean(weatherData.available || airQualityData.available);
  const result: EnvironmentContextData = {
    available: anyAvailable,
    locationLabel,
    coordinates: { lat, lng },
    fetchedAt: new Date().toISOString(),
    weather: weatherData,
    airQuality: airQualityData,
    unavailableReason: anyAvailable
      ? undefined
      : 'Live UV and air-quality feeds are unavailable for this area right now. Showing general outdoor eye-care guidance.',
  };

  setCached(environmentCache, cacheKey, result, 15 * 60 * 1000);
  return result;
}
