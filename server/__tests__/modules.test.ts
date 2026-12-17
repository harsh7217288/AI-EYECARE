import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCategoryTextQuery,
  calculateHaversineKm,
  clearMapsCachesForTests,
  mapGooglePlaceToClinicResult,
  searchEyeClinics,
} from '../services/mapsPlatformService.ts';
import {
  buildPersonalizedEyeCareGuide,
  resolveOccupationTemplate,
} from '../../src/services/educationService.ts';
import { analyzeFrameQuality } from '../../src/services/ipdPipeline/qualityAssessment.ts';
import {
  createSimulatedIpdDemo,
  runIpdMeasurementPipeline,
} from '../../src/services/ipdPipeline/measurementCalculator.ts';
import { PatientProfile } from '../../src/types/eyecare.ts';

function makeSolidFrame(
  width: number,
  height: number,
  r: number,
  g: number,
  b: number
): Uint8ClampedArray {
  const arr = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < arr.length; i += 4) {
    arr[i] = r;
    arr[i + 1] = g;
    arr[i + 2] = b;
    arr[i + 3] = 255;
  }
  return arr;
}

function makeSharpCheckerFrame(width: number, height: number): Uint8ClampedArray {
  const arr = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      const high = ((Math.floor(x / 3) + Math.floor(y / 3)) & 1) === 0;
      const val = high ? 175 : 95;
      arr[idx] = val;
      arr[idx + 1] = val;
      arr[idx + 2] = val;
      arr[idx + 3] = 255;
    }
  }
  return arr;
}

const BASE_PROFILE: PatientProfile = {
  fullName: 'Sam Rivera',
  age: 34,
  occupation: '',
  workEnvironment: 'office_ac',
  city: 'Bengaluru',
  pincode: '560038',
  dailyScreenHours: '2_to_4',
  outdoorExposure: 'moderate',
  contactLensUsage: 'none',
  additionalContext: '',
  updatedAt: '2026-12-10T00:00:00.000Z',
};

// ---------------- MODULE 1 TESTS ----------------

test('Module 1: Category queries and Haversine straight-line distance calculation', () => {
  assert.equal(buildCategoryTextQuery('eye_hospital'), 'eye hospital');
  assert.match(buildCategoryTextQuery('ophthalmology'), /ophthalm/);
  assert.match(buildCategoryTextQuery('optometry'), /optometr/);

  const dist = calculateHaversineKm(12.9716, 77.5946, 12.9784, 77.6408);
  assert.ok(dist > 4 && dist < 6, `Expected ~5km, got ${dist}`);
});

test('Module 1: Places API mapper handles partial fields without fabricating phone, rating, or openNow', () => {
  const mapped = mapGooglePlaceToClinicResult(
    {
      id: 'place-abc',
      displayName: { text: 'Metro Eye Clinic' },
      formattedAddress: '100 Main St, Bengaluru',
      location: { latitude: 12.9784, longitude: 77.6408 },
      // Notice: no phone, no rating, no currentOpeningHours
    },
    { lat: 12.9716, lng: 77.5946 }
  );

  assert.ok(mapped);
  assert.equal(mapped.name, 'Metro Eye Clinic');
  assert.equal(mapped.phone, undefined);
  assert.equal(mapped.rating, undefined);
  assert.equal(mapped.openNow, undefined);
  assert.equal(typeof mapped.approximateDistanceKm, 'number');
  assert.match(mapped.directionsUri, /google\.com\/maps/);
});

test('Module 1: Places API 429 RESOURCE_EXHAUSTED latches without retrying and throws QUOTA_EXHAUSTED', async () => {
  clearMapsCachesForTests();
  const prevKey = process.env.VITE_GOOGLE_MAPS_API_KEY;
  process.env.VITE_GOOGLE_MAPS_API_KEY = 'test-fake-key-for-unit-test';
  const origFetch = globalThis.fetch;
  let fetchCount = 0;

  globalThis.fetch = (async () => {
    fetchCount++;
    return new Response(
      JSON.stringify({ error: { status: 'RESOURCE_EXHAUSTED', message: 'Quota' } }),
      { status: 429, headers: { 'Content-Type': 'application/json' } }
    );
  }) as typeof fetch;

  try {
    await assert.rejects(
      () =>
        searchEyeClinics({
          lat: 12.97,
          lng: 77.59,
          category: 'all',
        }),
      (err: unknown) =>
        err instanceof Error &&
        'code' in err &&
        (err as { code: string }).code === 'QUOTA_EXCEEDED'
    );
    assert.equal(fetchCount, 1, 'Must never auto-retry a 429 Places response');
  } finally {
    globalThis.fetch = origFetch;
    if (prevKey === undefined) delete process.env.VITE_GOOGLE_MAPS_API_KEY;
    else process.env.VITE_GOOGLE_MAPS_API_KEY = prevKey;
  }
});

test('Module 1: Places API returning zero places returns clean empty array', async () => {
  clearMapsCachesForTests();
  const prevKey = process.env.VITE_GOOGLE_MAPS_API_KEY;
  process.env.VITE_GOOGLE_MAPS_API_KEY = 'test-fake-key-for-unit-test';
  const origFetch = globalThis.fetch;

  globalThis.fetch = (async () => {
    return new Response(JSON.stringify({ places: [] }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  }) as typeof fetch;

  try {
    const res = await searchEyeClinics({
      lat: 12.97,
      lng: 77.59,
      category: 'optometry',
    });
    assert.equal(res.ok, true);
    assert.deepEqual(res.clinics, []);
  } finally {
    globalThis.fetch = origFetch;
    if (prevKey === undefined) delete process.env.VITE_GOOGLE_MAPS_API_KEY;
    else process.env.VITE_GOOGLE_MAPS_API_KEY = prevKey;
  }
});

// ---------------- MODULE 2 TESTS ----------------

test('Module 2: Resolves supported occupations and handles missing occupation with general fallback', () => {
  assert.equal(resolveOccupationTemplate('Software Developer').template.id, 'programmer_developer');
  assert.equal(resolveOccupationTemplate('Graduate Student').template.id, 'student');
  assert.equal(resolveOccupationTemplate('Commercial Driver').template.id, 'driver');
  assert.equal(resolveOccupationTemplate('Outdoor Field Engineer').template.id, 'outdoor_worker');
  assert.equal(resolveOccupationTemplate('Graphic Designer').template.id, 'graphic_designer');

  const emptyOcc = resolveOccupationTemplate('');
  assert.equal(emptyOcc.template.id, 'general');
  assert.equal(emptyOcc.isGeneralFallback, true);
});

test('Module 2: High screen exposure + unavailable environmental data stays non-prescriptive', () => {
  const guide = buildPersonalizedEyeCareGuide(
    {
      ...BASE_PROFILE,
      occupation: '',
      dailyScreenHours: 'over_8',
      contactLensUsage: 'daily',
    },
    {
      available: false,
      locationLabel: 'Bengaluru 560038',
      unavailableReason: 'Feed offline',
    }
  );

  assert.equal(guide.occupationTrack.isGeneralFallback, true);
  assert.equal(guide.environmentalSummary.hasLiveMetrics, false);
  assert.ok(guide.educationalRecommendations.some((r) => /8\+ hours/i.test(r)));
  assert.ok(guide.optometristQuestions.length >= 2);
  assert.match(guide.medicalBoundaryNotice, /does not infer spectacle prescriptions/i);
});

// ---------------- MODULE 3 TESTS ----------------

test('Module 3: Dark lighting and excessive glare frames fail real on-device quality checks', () => {
  const darkResult = analyzeFrameQuality({
    data: makeSolidFrame(120, 120, 12, 12, 12),
    width: 120,
    height: 120,
  });
  assert.equal(darkResult.passed, false);
  assert.equal(darkResult.issue, 'insufficient_lighting');

  const glareResult = analyzeFrameQuality({
    data: makeSolidFrame(120, 120, 250, 250, 250),
    width: 120,
    height: 120,
  });
  assert.equal(glareResult.passed, false);
  assert.equal(glareResult.issue, 'excessive_glare');

  const blurryResult = analyzeFrameQuality({
    data: makeSolidFrame(120, 120, 128, 128, 128),
    width: 120,
    height: 120,
  });
  assert.equal(blurryResult.passed, false);
  assert.equal(blurryResult.issue, 'blurry');
});

test('Module 3: Sharp well-lit frame never fabricates mm IPD when calibration is unavailable', async () => {
  const sharpPixels = makeSharpCheckerFrame(160, 160);
  const outcome = await runIpdMeasurementPipeline({
    frame: { data: sharpPixels, width: 160, height: 160 },
    imageSource: null,
  });

  assert.equal(outcome.quality.passed, true);
  assert.equal(outcome.measurementAvailable, false);
  assert.equal(outcome.failureCategory, 'calibration_unavailable');
  assert.ok(
    outcome.stages.some((s) => s.status === 'calibration_unavailable'),
    'Must transparently mark scale calibration unavailable'
  );
});

test('Module 3: Explicit simulated demonstration mode is watermarked and separated', () => {
  const demo = createSimulatedIpdDemo();
  assert.equal(demo.isSimulated, true);
  assert.match(demo.confidenceLabel, /Simulated demonstration only/i);
  assert.match(demo.confidenceLabel, /unsuitable for ordering spectacles/i);
});
