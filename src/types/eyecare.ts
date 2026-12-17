export type SymptomId =
  | 'redness'
  | 'itching'
  | 'irritation'
  | 'watering'
  | 'pain'
  | 'blurred_vision'
  | 'light_sensitivity'
  | 'swelling'
  | 'foreign_body';

export type AffectedEye = 'left' | 'right' | 'both';

export type SymptomDuration =
  | 'started_recently'
  | 'under_24h'
  | '1_to_3_days'
  | '4_to_7_days'
  | 'over_a_week';

export type RiskFactorId =
  | 'eye_trauma'
  | 'chemical_exposure'
  | 'penetrating_object'
  | 'sudden_vision_change'
  | 'severe_pain'
  | 'contact_lens_use'
  | 'eye_discharge'
  | 'recent_eye_surgery';

export type TriageUrgency =
  | 'emergency'
  | 'same_day'
  | 'routine'
  | 'uncertain';

export type ImageQualityLevel = 'adequate' | 'poor' | 'unable_to_assess';

export type ImageSlotKey = 'leftEye' | 'rightEye' | 'additional';

export interface UploadedEyeImage {
  slot: ImageSlotKey;
  file?: File;
  fileName: string;
  fileSizeBytes: number;
  mimeType: string;
  previewUrl: string;
  qualityStatus: 'acceptable' | 'low_light' | 'blurry';
  uploadedAt: string;
}

export type WorkEnvironment =
  | 'office_ac'
  | 'home_desk'
  | 'clinical_lab'
  | 'outdoor_field'
  | 'vehicle_cabin'
  | 'mixed';

export interface PatientProfile {
  fullName: string;
  age: number | '';
  occupation: string;
  workEnvironment?: WorkEnvironment;
  city: string;
  pincode: string;
  dailyScreenHours: 'under_2' | '2_to_4' | '5_to_8' | 'over_8';
  outdoorExposure: 'minimal' | 'moderate' | 'high';
  contactLensUsage: 'none' | 'occasional' | 'daily';
  additionalContext: string;
  updatedAt: string;
  isDemoData?: boolean;
}

export interface SymptomAssessmentDraft {
  symptoms: SymptomId[];
  affectedEye: AffectedEye | '';
  duration: SymptomDuration | '';
  riskFactors: RiskFactorId[];
  notes: string;
}

export interface ScreeningReport {
  id: string;
  createdAt: string;
  isDemoData: boolean;
  source: 'gemini' | 'demo';
  urgency: TriageUrgency;
  urgencyTitle: string;
  urgencySummary: string;
  symptomsReported: string[];
  affectedEyeLabel: string;
  durationLabel: string;
  riskFlagsTriggered: string[];
  redFlags: string[];
  limitedObservations: string[];
  imageQualityStatus: ImageQualityLevel;
  safetyWarnings: string[];
  recommendedNextAction: string;
  educationalGuidance: string[];
  limitations: string;
  clinicianReviewRequired: boolean;
  rulesetVersion: string;
  provisionalRulesetNotice: string;
  safetyOverrideApplied: boolean;
  imagesIncludedCount: number;
}

export type ClinicCategoryFilter =
  | 'all'
  | 'eye_hospital'
  | 'ophthalmology'
  | 'optometry';

export interface ClinicResult {
  id: string;
  name: string;
  categoryLabel: string;
  address: string;
  shortAddress?: string;
  lat?: number;
  lng?: number;
  approximateDistanceKm?: number;
  phone?: string;
  rating?: number;
  userRatingCount?: number;
  openNow?: boolean;
  weekdayDescriptions?: string[];
  businessStatus?: string;
  websiteUri?: string;
  directionsUri: string;
  googleMapsUri?: string;
}

export interface ClinicSearchResponse {
  ok: true;
  clinics: ClinicResult[];
  searchOrigin?: {
    lat: number;
    lng: number;
    label?: string;
    source: 'device_gps' | 'geocoded_query';
  };
  category: ClinicCategoryFilter;
  queryLabel: string;
}

export interface EnvironmentContextData {
  available: boolean;
  locationLabel?: string;
  coordinates?: {
    lat: number;
    lng: number;
  };
  fetchedAt?: string;
  unavailableReason?: string;
  weather?: {
    available: boolean;
    uvIndex?: number;
    relativeHumidity?: number;
    conditionText?: string;
    windSpeedKmh?: number;
    visibilityKm?: number;
  };
  airQuality?: {
    available: boolean;
    uaqi?: number;
    category?: string;
    dominantPollutant?: string;
    pm25?: number;
    pm10?: number;
    generalRecommendation?: string;
  };
}

export interface EducationArticle {
  id: string;
  title: string;
  category: string;
  readTime: string;
  summary: string;
  relevantOccupations: string[];
  keyTakeaways: string[];
  imageUrl?: string;
}

export interface ConsentSettings {
  temporaryImageProcessing: boolean;
  storeImagesAfterScreening: boolean;
  personalizedEducation: boolean;
  anonymousQualityAudit: boolean;
}

export interface IpdDemoMeasurement {
  binocularMm: number;
  leftHalfMm: number;
  rightHalfMm: number;
  confidenceLabel: string;
  capturedAt: string;
  isSimulated: true;
}
