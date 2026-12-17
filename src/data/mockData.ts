import {
  ConsentSettings,
  EducationArticle,
  PatientProfile,
  RiskFactorId,
  ScreeningReport,
  SymptomDuration,
  SymptomId,
  WorkEnvironment,
} from '../types/eyecare';

export const ASSET_IMAGES = {
  heroConsultation: '/src/assets/images/hero_eyecare_consultation_1796985348320.jpg',
  eyeCaptureGuide: '/src/assets/images/eye_capture_guide_good_1796985348050.jpg',
  ipdCalibrationGuide: '/src/assets/images/ipd_calibration_guide_1796985347326.jpg',
  educationScreenStrain: '/src/assets/images/education_screen_strain_1796985349550.jpg',
  patientAvatar: '/src/assets/images/patient_avatar_default_1796985349538.jpg',
} as const;

export const SYMPTOM_OPTIONS: Array<{
  id: SymptomId;
  label: string;
  description: string;
  caution?: boolean;
}> = [
  { id: 'redness', label: 'Redness', description: 'Visible blood vessels or pink tone in the white of the eye' },
  { id: 'itching', label: 'Itching', description: 'Urge to rub eyelids or corners of the eye' },
  { id: 'irritation', label: 'Irritation or dryness', description: 'Scratchy, burning, or tired feeling on the eye surface' },
  { id: 'watering', label: 'Excessive watering', description: 'Tearing more than usual without clear cause' },
  { id: 'pain', label: 'Eye pain or ache', description: 'Sharp, throbbing, or deep aching discomfort', caution: true },
  { id: 'blurred_vision', label: 'Blurred vision', description: 'Noticeable drop in sharpness or hazy focus', caution: true },
  { id: 'light_sensitivity', label: 'Light sensitivity', description: 'Discomfort or squinting in normal indoor or outdoor light', caution: true },
  { id: 'swelling', label: 'Eyelid swelling', description: 'Puffiness or tenderness around upper or lower lids' },
  { id: 'foreign_body', label: 'Foreign-body sensation', description: 'Feeling like grit, dust, or an eyelash is trapped' },
];

export const DURATION_OPTIONS: Array<{ id: SymptomDuration; label: string; hint: string }> = [
  { id: 'started_recently', label: 'Started within the last few hours', hint: 'Sudden or very recent onset' },
  { id: 'under_24h', label: 'Less than 24 hours', hint: 'Developed over the past day' },
  { id: '1_to_3_days', label: '1 to 3 days', hint: 'Persisting across multiple days' },
  { id: '4_to_7_days', label: '4 to 7 days', hint: 'Nearly a full week without resolving' },
  { id: 'over_a_week', label: 'More than a week', hint: 'Ongoing for 7+ days' },
];

export const RISK_FACTOR_OPTIONS: Array<{
  id: RiskFactorId;
  label: string;
  description: string;
  critical: boolean;
}> = [
  {
    id: 'chemical_exposure',
    label: 'Recent chemical, cleaner, or splash exposure',
    description: 'Any household, lab, or industrial liquid or powder entering the eye',
    critical: true,
  },
  {
    id: 'penetrating_object',
    label: 'Suspected penetrating injury or embedded object',
    description: 'Metal shard, glass, wood splinter, or sharp object lodged in the eye',
    critical: true,
  },
  {
    id: 'eye_trauma',
    label: 'Direct hit, scratch, or eye injury',
    description: 'Impact from an object, fingernail, branch, or high-speed particle',
    critical: true,
  },
  {
    id: 'sudden_vision_change',
    label: 'Sudden vision loss, curtain, or flashes',
    description: 'Rapid darkening, shadow across vision, or sudden burst of floaters',
    critical: true,
  },
  {
    id: 'severe_pain',
    label: 'Severe or worsening eye pain',
    description: 'Pain accompanied by headache, nausea, or halos around lights',
    critical: true,
  },
  {
    id: 'contact_lens_use',
    label: 'Contact lens wear in the past 48 hours',
    description: 'Especially overnight wear, swimming, or tap-water rinsing',
    critical: false,
  },
  {
    id: 'eye_discharge',
    label: 'Thick yellow or green discharge',
    description: 'Sticky crusting sealing the eyelids on waking',
    critical: false,
  },
  {
    id: 'recent_eye_surgery',
    label: 'Eye surgery or procedure within 6 weeks',
    description: 'Recent LASIK, cataract, or corneal care',
    critical: false,
  },
];

export const WORK_ENVIRONMENT_OPTIONS: Array<{
  id: WorkEnvironment;
  label: string;
  description: string;
}> = [
  {
    id: 'office_ac',
    label: 'Air-conditioned office / studio',
    description: 'Indoor screens under cooled or dry circulating air',
  },
  {
    id: 'home_desk',
    label: 'Home desk / indoor study',
    description: 'Extended monitor, tablet, or reading sessions indoors',
  },
  {
    id: 'outdoor_field',
    label: 'Outdoor field / open site',
    description: 'Direct sun, wind, dust, or reflected surface glare',
  },
  {
    id: 'vehicle_cabin',
    label: 'Driving / transit cabin',
    description: 'Road glare, night headlights, and cabin AC airflow',
  },
  {
    id: 'clinical_lab',
    label: 'Clinical / laboratory / workshop',
    description: 'Bright overhead lighting, precision focus, or splash hazards',
  },
  {
    id: 'mixed',
    label: 'Mixed indoor & outdoor routine',
    description: 'Alternating between screens and outdoor travel',
  },
];

export const DEFAULT_DEMO_PROFILE: PatientProfile = {
  fullName: 'Maya Lin',
  age: 32,
  occupation: 'Product Designer',
  workEnvironment: 'office_ac',
  city: 'Bengaluru',
  pincode: '560038',
  dailyScreenHours: 'over_8',
  outdoorExposure: 'moderate',
  contactLensUsage: 'occasional',
  additionalContext: 'Works on dual monitors in air-conditioned studio; mild seasonal pollen sensitivity.',
  updatedAt: '2026-12-08T10:15:00.000Z',
  isDemoData: true,
};

export const DEFAULT_CONSENT_SETTINGS: ConsentSettings = {
  temporaryImageProcessing: true,
  storeImagesAfterScreening: false,
  personalizedEducation: true,
  anonymousQualityAudit: false,
};

export const DEMO_SCREENING_HISTORY: ScreeningReport[] = [
  {
    id: 'demo-report-01',
    createdAt: '2026-12-02T14:20:00.000Z',
    isDemoData: true,
    source: 'demo',
    urgency: 'routine',
    urgencyTitle: 'Routine professional assessment recommended',
    urgencySummary:
      'Reported dryness and mild evening redness after extended screen work are non-urgent, but persistent discomfort warrants an optometry check.',
    symptomsReported: ['Redness', 'Irritation or dryness'],
    affectedEyeLabel: 'Both eyes',
    durationLabel: '4 to 7 days',
    riskFlagsTriggered: [],
    redFlags: [],
    limitedObservations: [
      'Mild conjunctival redness noted along the exposed interpalpebral zone in natural lighting.',
      'No gross eyelid swelling or purulent crusting visible in submitted demonstration photos.',
    ],
    imageQualityStatus: 'adequate',
    safetyWarnings: [
      'Screening outputs are informational only and cannot rule out corneal inflammation, dry-eye disease, or refractive changes.',
    ],
    recommendedNextAction:
      'Schedule a routine optometrist or ophthalmologist visit within 1–2 weeks. Pause contact lens wear until examined if discomfort persists.',
    educationalGuidance: [
      'Follow the 20-20-20 visual break rhythm during multi-hour screen sessions.',
      'Position monitors slightly below eye level to lower tear-film evaporation.',
      'Avoid unverified medicated drops without a clinician evaluation.',
    ],
    limitations:
      'Demonstration record only. Smartphone photographs cannot measure eye pressure, inspect the retina, or rule out corneal or internal eye disease.',
    clinicianReviewRequired: true,
    rulesetVersion: 'provisional-v0.1.0',
    provisionalRulesetNotice: 'Provisional — pending formal review by qualified eye-care professionals',
    safetyOverrideApplied: false,
    imagesIncludedCount: 2,
  },
  {
    id: 'demo-report-02',
    createdAt: '2026-10-19T09:05:00.000Z',
    isDemoData: true,
    source: 'demo',
    urgency: 'same_day',
    urgencyTitle: 'Same-day professional assessment advised',
    urgencySummary:
      'Unilateral watering combined with light sensitivity and recent contact lens use requires prompt in-person slit-lamp inspection.',
    symptomsReported: ['Watering', 'Light sensitivity', 'Foreign-body sensation'],
    affectedEyeLabel: 'Left eye',
    durationLabel: 'Less than 24 hours',
    riskFlagsTriggered: ['Contact lens wear in the past 48 hours'],
    redFlags: ['Contact lens wearers with new eye symptoms require same-day evaluation and must keep lenses out.'],
    limitedObservations: [
      'Slight squinting asymmetry due to ambient light sensitivity.',
      'Surface clarity cannot be evaluated reliably on a smartphone lens; microscopic exam required.',
    ],
    imageQualityStatus: 'poor',
    safetyWarnings: [
      'Contact lens wearers with redness, light sensitivity, or foreign-body sensation must be evaluated promptly to rule out corneal abrasion or infection.',
    ],
    recommendedNextAction:
      'Remove contact lenses immediately and attend a same-day eye clinic appointment. Bring your lens case if advised.',
    educationalGuidance: [
      'Do not reinsert contact lenses until cleared by an eye care professional.',
      'Wear UV-protective sunglasses outdoors if bright light increases discomfort.',
    ],
    limitations:
      'Demonstration record only. Partial lighting and squinting limited visibility; only a slit-lamp exam can evaluate corneal clarity.',
    clinicianReviewRequired: true,
    rulesetVersion: 'provisional-v0.1.0',
    provisionalRulesetNotice: 'Provisional — pending formal review by qualified eye-care professionals',
    safetyOverrideApplied: true,
    imagesIncludedCount: 1,
  },
];

export const EDUCATION_ARTICLES: EducationArticle[] = [
  {
    id: 'edu-screen-ergonomics',
    title: 'Screen Ergonomics & Blink Recovery for Heavy Display Work',
    category: 'Digital Environment',
    readTime: '3 min read',
    summary:
      'Extended focus on crisp displays lowers natural blink rates by nearly half, destabilizing the tear film and causing evening redness.',
    relevantOccupations: ['Product Designer', 'Software Engineer', 'Analyst', 'Student', 'Writer'],
    keyTakeaways: [
      'Keep your screen 50–70 cm away with the top edge slightly below horizontal eye level.',
      'Use the 20-20-20 cadence: every 20 minutes, look 20 feet away for 20 seconds.',
      'Angle airflow vents away from your face in air-conditioned rooms.',
    ],
    imageUrl: ASSET_IMAGES.educationScreenStrain,
  },
  {
    id: 'edu-contact-lens-safety',
    title: 'Contact Lens Red Flags Every Wearer Should Know',
    category: 'Lens Hygiene',
    readTime: '4 min read',
    summary:
      'Recognizing early signs when lenses should come out immediately can prevent minor surface irritation from escalating into corneal ulcers.',
    relevantOccupations: ['All', 'Designer', 'Healthcare', 'Outdoor'],
    keyTakeaways: [
      'Remove lenses at the first sign of redness, watering, or light sensitivity.',
      'Never rinse lenses or storage cases with tap water or shower while wearing them.',
      'Bring your lens case and solution details if you attend an urgent clinic visit.',
    ],
  },
  {
    id: 'edu-uv-outdoor',
    title: 'UV Protection & Dust Shielding in High-Glare Environments',
    category: 'Outdoor Exposure',
    readTime: '3 min read',
    summary:
      'Wind, urban particulates, and ultraviolet glare accelerate surface dryness and long-term UV stress on the cornea and lens.',
    relevantOccupations: ['Field Engineer', 'Driver', 'Athlete', 'Outdoor'],
    keyTakeaways: [
      'Choose wrap-around eyewear rated UV400 for bright commutes and midday sun.',
      'Flush grit gently with sterile saline rather than rubbing irritated eyelids.',
      'Seek immediate medical irrigation if concrete, lime, or chemical dust enters the eye.',
    ],
  },
  {
    id: 'edu-when-urgent',
    title: 'When Eye Symptoms Need Same-Day Emergency Care',
    category: 'Care Navigation',
    readTime: '2 min read',
    summary:
      'Knowing which symptoms are safe for routine scheduling versus immediate hospital evaluation protects long-term vision.',
    relevantOccupations: ['All'],
    keyTakeaways: [
      'Chemical splashes require immediate 15–20 minute water or saline flushing before travel.',
      'Sudden flashes, curtain-like shadows, or severe pain with halos need emergency review.',
      'Do not apply leftover antibiotic or steroid drops prior to clinician examination.',
    ],
  },
];
