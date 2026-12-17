import {
  EnvironmentContextData,
  PatientProfile,
  WorkEnvironment,
} from '../types/eyecare';

export type OccupationTrackId =
  | 'programmer_developer'
  | 'student'
  | 'driver'
  | 'outdoor_worker'
  | 'graphic_designer'
  | 'general';

export interface OccupationProfileTemplate {
  id: OccupationTrackId;
  label: string;
  keywords: string[];
  considerations: string[];
  recommendations: string[];
  optometristQuestions: string[];
}

export const OCCUPATION_REGISTRY: OccupationProfileTemplate[] = [
  {
    id: 'programmer_developer',
    label: 'Programmer / Software Developer',
    keywords: [
      'software',
      'developer',
      'programmer',
      'software engineer',
      'systems engineer',
      'coding',
      'coder',
      'devops',
      'qa',
      'frontend',
      'backend',
      'full stack',
      'data scientist',
      'analyst',
    ],
    considerations: [
      'Sustained code reading and multi-monitor scanning tend to lower blink frequency and trigger incomplete blinks.',
      'High-contrast dark or bright IDEs under overhead office lighting can amplify perceived glare and end-of-day eye fatigue.',
      'Close-to-intermediate focusing demands stay high for hours without natural distance-focus breaks.',
    ],
    recommendations: [
      'Position your main monitor 50–70 cm away with the top bezel slightly below eye level to reduce exposed tear-film area.',
      'Follow the 20-20-20 focus reset: every 20 minutes, look at an object ~20 feet away for 20 seconds.',
      'Match screen brightness roughly to room lighting and reduce direct window reflections behind your chair.',
    ],
    optometristQuestions: [
      'Could my workstation distance or viewing angle be contributing to evening focus fatigue?',
      'Are there signs of tear-film dryness or incomplete blinking during long coding sessions?',
      'Would ergonomic or task-specific lighting adjustments be helpful for multi-screen work?',
    ],
  },
  {
    id: 'student',
    label: 'Student & Academic Study',
    keywords: [
      'student',
      'university',
      'college',
      'school',
      'scholar',
      'researcher',
      'phd',
      'intern',
    ],
    considerations: [
      'Alternating rapidly between close textbooks, laptops, and lecture boards challenges focusing flexibility.',
      'Late-evening study in dim dorm or desk lighting increases visual effort and eye strain.',
      'Extended tablet reading often brings screens closer than desktop ergonomics recommend.',
    ],
    recommendations: [
      'Keep reading material and tablets at least 35–40 cm from your eyes rather than holding them close.',
      'Use even ambient room lighting alongside a focused desk lamp instead of reading in a dark room.',
      'Step outside for natural daylight breaks between long study blocks.',
    ],
    optometristQuestions: [
      'Are my focusing muscles adjusting smoothly between close study notes and distance boards?',
      'How often should I schedule routine eye exams during heavy academic semesters?',
      'Are there safe habits to manage tired eyes during exam preparation weeks?',
    ],
  },
  {
    id: 'driver',
    label: 'Driver & Road Transit',
    keywords: [
      'driver',
      'chauffeur',
      'taxi',
      'cab',
      'delivery',
      'courier',
      'truck',
      'pilot',
      'rider',
      'logistics',
    ],
    considerations: [
      'Road glare from sunlight, wet asphalt, and oncoming LED headlights places heavy demands on contrast and glare recovery.',
      'Dashboard air-conditioning vents directed toward the face rapidly dry out the ocular surface.',
      'Peripheral motion vigilance and quick mirror-to-horizon focus shifts require reliable distance clarity.',
    ],
    recommendations: [
      'Aim cabin AC vents away from your face and toward the windshield or footwell.',
      'Keep windshield glass clean inside and outside to cut stray scatter from oncoming headlights.',
      'Wear UV400 sunglasses during bright daytime driving (and avoid tinted lenses after dusk).',
    ],
    optometristQuestions: [
      'What can cause halos, glare, or slower recovery from oncoming headlights at night?',
      'Is my distance clarity and peripheral awareness suitable for prolonged daytime and night driving?',
      'Are there non-tinted lens coatings or frame considerations worth discussing for daytime road glare?',
    ],
  },
  {
    id: 'outdoor_worker',
    label: 'Outdoor Worker & Field Operations',
    keywords: [
      'outdoor',
      'field',
      'construction',
      'civil',
      'farmer',
      'agricult',
      'survey',
      'site',
      'gardener',
      'athlete',
      'coach',
    ],
    considerations: [
      'Cumulative UV exposure from direct sunlight and reflections off concrete, sand, or water stresses ocular surface tissues.',
      'Windborne dust, pollen, and airborne particulates raise irritation and foreign-body risk.',
      'Industrial or field materials (cement, lime, fertilizers, solvents) pose splash hazards.',
    ],
    recommendations: [
      'Wear wrap-around UV400 eyewear or impact-rated protective shields appropriate for your worksite.',
      'Avoid rubbing eyes with dusty hands; rinse gently with sterile saline or clean water if grit enters.',
      'If chemical dust or liquid splashes into the eye, flush continuously for 15–20 minutes and seek immediate emergency care.',
    ],
    optometristQuestions: [
      'What wrap-around UV400 or safety eyewear standards best fit my outdoor work hazards?',
      'Do you notice signs of UV-related surface dryness or wind irritation on my eyes?',
      'What is the safest eye-wash routine to keep in my field kit?',
    ],
  },
  {
    id: 'graphic_designer',
    label: 'Graphic & Product Designer',
    keywords: [
      'designer',
      'graphic',
      'product designer',
      'ui',
      'ux',
      'illustrator',
      'architect',
      'animator',
      'photographer',
      'video editor',
    ],
    considerations: [
      'Fine pixel-level inspection and color-critical grading reduce natural blink rates.',
      'Color-calibrated displays often avoid warm night-shift filters, making controlled room lighting even more important.',
      'Prolonged static posture close to high-resolution monitors increases neck and visual fatigue.',
    ],
    recommendations: [
      'Keep workspace bias lighting soft behind the monitor so high contrast does not fatigue your eyes while preserving color accuracy.',
      'Schedule deliberate 20-second far-focus pauses after zooming in on detailed vector or retouching work.',
      'Use artificial tear comfort drops (preservative-free if used frequently) only as general lubrication comfort if appropriate for you.',
    ],
    optometristQuestions: [
      'How can I manage end-of-day dryness without altering my monitor color calibration?',
      'Could subtle focus fatigue explain why fine typography blurs late in the afternoon?',
      'Are there blink-efficiency habits or lid-hygiene routines you recommend for detail-intensive screen work?',
    ],
  },
];

const GENERAL_FALLBACK_TEMPLATE: OccupationProfileTemplate = {
  id: 'general',
  label: 'General Visual Comfort & Eye Wellness',
  keywords: [],
  considerations: [
    'Even everyday reading, phone use, and commuting combine near-focus work with indoor airflow and outdoor UV shifts.',
    'Subtle visual fatigue often builds gradually before any obvious redness or discomfort appears.',
  ],
  recommendations: [
    'Take periodic far-distance visual breaks during uninterrupted phone or reading sessions.',
    'Protect eyes outdoors with UV400 sunglasses on bright days, even under light cloud cover.',
    'Schedule routine comprehensive eye exams to establish a healthy baseline—even when vision feels clear.',
  ],
  optometristQuestions: [
    'How often should someone of my age and daily routine get a routine eye examination?',
    'Are there subtle tear-film or eye-strain signs I should watch for between visits?',
  ],
};

export interface PersonalizedEyeCareGuide {
  occupationTrack: {
    id: OccupationTrackId;
    label: string;
    enteredOccupation: string;
    isGeneralFallback: boolean;
  };
  lifestyleSummary: string;
  workEnvironmentLabel: string;
  occupationConsiderations: string[];
  environmentalSummary: {
    hasLiveMetrics: boolean;
    locationLabel: string;
    highlights: string[];
    guidance: string[];
    separationNotice: string;
  };
  educationalRecommendations: string[];
  optometristQuestions: string[];
  medicalBoundaryNotice: string;
}

export function resolveOccupationTemplate(occupation: string): {
  template: OccupationProfileTemplate;
  isGeneralFallback: boolean;
} {
  const normalized = occupation.trim().toLowerCase();
  if (!normalized) {
    return { template: GENERAL_FALLBACK_TEMPLATE, isGeneralFallback: true };
  }

  for (const candidate of OCCUPATION_REGISTRY) {
    if (
      candidate.keywords.some((kw) => normalized.includes(kw))
    ) {
      return { template: candidate, isGeneralFallback: false };
    }
  }

  return { template: GENERAL_FALLBACK_TEMPLATE, isGeneralFallback: true };
}

export function formatWorkEnvironmentLabel(env?: WorkEnvironment): string {
  switch (env) {
    case 'office_ac':
      return 'Air-conditioned office / studio';
    case 'home_desk':
      return 'Home desk / indoor study';
    case 'outdoor_field':
      return 'Outdoor field / open site';
    case 'vehicle_cabin':
      return 'Driving / transit cabin';
    case 'clinical_lab':
      return 'Clinical / laboratory / workshop';
    case 'mixed':
      return 'Mixed indoor & outdoor routine';
    default:
      return 'Standard indoor / mixed environment';
  }
}

function screenHoursLabel(hours: PatientProfile['dailyScreenHours']): string {
  switch (hours) {
    case 'under_2':
      return 'under 2 hours/day of screen exposure';
    case '2_to_4':
      return '2–4 hours/day of screen exposure';
    case '5_to_8':
      return '5–8 hours/day of screen exposure';
    case 'over_8':
      return 'over 8 hours/day of screen exposure';
  }
}

function outdoorLabel(level: PatientProfile['outdoorExposure']): string {
  switch (level) {
    case 'minimal':
      return 'minimal outdoor time';
    case 'moderate':
      return 'moderate daily outdoor exposure';
    case 'high':
      return 'high outdoor exposure';
  }
}

export function buildPersonalizedEyeCareGuide(
  profile: PatientProfile,
  environment: EnvironmentContextData | null
): PersonalizedEyeCareGuide {
  const { template, isGeneralFallback } = resolveOccupationTemplate(
    profile.occupation || ''
  );

  const workEnvLabel = formatWorkEnvironmentLabel(profile.workEnvironment);
  const enteredOcc = profile.occupation?.trim() || '';
  const ageNum = typeof profile.age === 'number' ? profile.age : undefined;

  const lensSummary =
    profile.contactLensUsage === 'daily'
      ? 'daily contact lens wear'
      : profile.contactLensUsage === 'occasional'
        ? 'occasional contact lens wear'
        : 'no contact lens wear';

  const lifestyleSummary = `${
    enteredOcc ? `${enteredOcc} profile` : 'General patient profile'
  }${ageNum ? ` (age ${ageNum})` : ''} with ${screenHoursLabel(
    profile.dailyScreenHours
  )}, ${outdoorLabel(profile.outdoorExposure)}, and ${lensSummary} in a ${workEnvLabel.toLowerCase()}.`;

  const considerations = [...template.considerations];
  if (
    profile.dailyScreenHours === '5_to_8' ||
    profile.dailyScreenHours === 'over_8'
  ) {
    considerations.push(
      'Extended daily screen duration (>5 hours) increases tear evaporation and near-focus demand regardless of job role.'
    );
  }
  if (profile.workEnvironment === 'office_ac' || profile.workEnvironment === 'vehicle_cabin') {
    considerations.push(
      'Cooled or recirculated air-conditioned airflow lowers ambient humidity and can dry the ocular surface faster.'
    );
  }
  if (profile.workEnvironment === 'clinical_lab') {
    considerations.push(
      'Laboratory or workshop settings warrant splash-shield discipline and easy access to eyewash stations.'
    );
  }
  if (profile.contactLensUsage !== 'none') {
    considerations.push(
      'Contact lens wear requires prompt removal and clinical evaluation if new redness, pain, or light sensitivity develops.'
    );
  }
  if (ageNum && ageNum >= 40) {
    considerations.push(
      'Around age 40 and beyond, natural near-focusing flexibility gradually changes—a normal topic for routine optometry checkups.'
    );
  }

  const recommendations = [...template.recommendations];
  if (profile.dailyScreenHours === 'over_8') {
    recommendations.unshift(
      'With 8+ hours of daily display time, build a micro-break timer into your workday and keep room humidity comfortable.'
    );
  }
  if (profile.contactLensUsage !== 'none') {
    recommendations.push(
      'Never sleep in lenses unless explicitly approved by your clinician, never rinse with tap water, and switch to glasses immediately if eyes feel irritated.'
    );
  }
  if (profile.outdoorExposure === 'high' && template.id !== 'outdoor_worker') {
    recommendations.push(
      'Because you spend substantial time outdoors, use UV400 sunglasses during midday sun to lower surface and UV stress.'
    );
  }

  const questions = [...template.optometristQuestions];
  if (profile.contactLensUsage !== 'none') {
    questions.push(
      'Does my current contact lens wearing schedule and cleaning routine match my daily screen or outdoor environment?'
    );
  }
  if (ageNum && ageNum >= 40) {
    questions.push(
      'Are there normal age-related near-focus or tear-film changes I should keep in mind during routine exams?'
    );
  }

  // Environmental awareness section — strictly separated from clinical diagnosis
  const highlights: string[] = [];
  const envGuidance: string[] = [];
  const locationLabel =
    environment?.locationLabel ||
    [profile.city, profile.pincode].filter(Boolean).join(', ') ||
    'Your area';

  if (environment?.available) {
    const w = environment.weather;
    const aq = environment.airQuality;

    if (w?.available) {
      if (typeof w.uvIndex === 'number') {
        highlights.push(`UV Index: ${w.uvIndex}`);
        if (w.uvIndex >= 6) {
          envGuidance.push(
            `Current UV index (${w.uvIndex}) is elevated—wear UV400 sunglasses and a brimmed hat when outdoors.`
          );
        } else if (w.uvIndex >= 3) {
          envGuidance.push(
            `Moderate UV levels (${w.uvIndex}) make UV-blocking sunglasses worthwhile for midday outdoor time.`
          );
        } else {
          envGuidance.push(
            `Low current UV index (${w.uvIndex}); basic outdoor glare protection remains good practice.`
          );
        }
      }
      if (typeof w.relativeHumidity === 'number') {
        highlights.push(`Humidity: ${w.relativeHumidity}%`);
        if (w.relativeHumidity < 40) {
          envGuidance.push(
            `Relatively dry air (${w.relativeHumidity}% humidity) can speed up tear evaporation—mindful blinking and indoor hydration help comfort.`
          );
        }
      }
      if (w.conditionText) {
        highlights.push(`Sky: ${w.conditionText}`);
      }
      if (typeof w.windSpeedKmh === 'number' && w.windSpeedKmh >= 20) {
        highlights.push(`Wind: ${Math.round(w.windSpeedKmh)} km/h`);
        envGuidance.push(
          'Breezy conditions carry fine dust and accelerate tear evaporation; wrap-around eyewear shields the eye surface.'
        );
      }
    }

    if (aq?.available) {
      if (typeof aq.uaqi === 'number') {
        highlights.push(
          `Air Quality (UAQI): ${aq.uaqi}${aq.category ? ` · ${aq.category}` : ''}`
        );
      }
      if (typeof aq.pm25 === 'number') {
        highlights.push(`PM2.5: ${aq.pm25} µg/m³`);
      }
      if (aq.uaqi !== undefined && aq.uaqi < 60) {
        envGuidance.push(
          'Lower ambient air quality can leave eyes feeling gritty or irritated outdoors—avoid rubbing eyes and flush gently with sterile saline if needed.'
        );
      } else if (aq.generalRecommendation) {
        envGuidance.push(aq.generalRecommendation);
      }
    }
  }

  if (envGuidance.length === 0) {
    envGuidance.push(
      'General outdoor awareness: protect eyes from midday UV with UV400 eyewear, shield eyes on windy or dusty commutes, and stay mindful of dry indoor air conditioning.'
    );
  }

  return {
    occupationTrack: {
      id: template.id,
      label: template.label,
      enteredOccupation: enteredOcc || 'Not specified',
      isGeneralFallback,
    },
    lifestyleSummary,
    workEnvironmentLabel: workEnvLabel,
    occupationConsiderations: Array.from(new Set(considerations)),
    environmentalSummary: {
      hasLiveMetrics: Boolean(environment?.available),
      locationLabel,
      highlights,
      guidance: Array.from(new Set(envGuidance)),
      separationNotice:
        'Environmental metrics describe ambient weather and air conditions only—they are educational context and not medical conclusions.',
    },
    educationalRecommendations: Array.from(new Set(recommendations)),
    optometristQuestions: Array.from(new Set(questions)),
    medicalBoundaryNotice:
      'Educational guidance only. EyeCare AI does not infer spectacle prescriptions, recommend specific lens powers, or claim any lens is medically necessary based on occupation or location.',
  };
}

export async function fetchEnvironmentForLocation(params: {
  locationQuery?: string;
  lat?: number;
  lng?: number;
}): Promise<EnvironmentContextData> {
  const url = new URL('/api/environment', window.location.origin);
  if (typeof params.lat === 'number' && typeof params.lng === 'number') {
    url.searchParams.set('lat', String(params.lat));
    url.searchParams.set('lng', String(params.lng));
  }
  if (params.locationQuery?.trim()) {
    url.searchParams.set('locationQuery', params.locationQuery.trim());
  }

  try {
    const res = await fetch(url.toString());
    if (res.status === 429) {
      const errData = (await res.json().catch(() => null)) as {
        code?: string;
      } | null;
      if (errData?.code === 'QUOTA_EXCEEDED') {
        window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
      }
      return {
        available: false,
        locationLabel: params.locationQuery,
        unavailableReason:
          'Live regional environmental readings reached the daily API limit. Showing general environmental eye-care guidance.',
      };
    }
    const json = (await res.json()) as {
      ok?: boolean;
      environment?: EnvironmentContextData;
    };
    if (json?.environment) {
      return json.environment;
    }
  } catch {
    // Graceful non-crashing fallback when offline or server unreachable
  }

  return {
    available: false,
    locationLabel: params.locationQuery,
    unavailableReason:
      'Live regional UV and air-quality readings are currently unavailable. General environmental guidance applies.',
  };
}
