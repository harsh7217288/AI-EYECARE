export type IpdPipelineStageStatus =
  | 'passed'
  | 'failed'
  | 'not_implemented'
  | 'calibration_unavailable'
  | 'skipped';

export type QualityIssueCode =
  | 'adequate'
  | 'insufficient_lighting'
  | 'excessive_glare'
  | 'blurry'
  | 'invalid_frame';

export interface PixelFrameInput {
  data: Uint8ClampedArray;
  width: number;
  height: number;
}

export interface QualityAssessmentResult {
  passed: boolean;
  issue: QualityIssueCode;
  meanLuminance: number;
  contrastStdDev: number;
  glareRatio: number;
  sharpnessScore: number;
  message: string;
  recoveryTip?: string;
}

export interface Point {
  x: number;
  y: number;
}

export interface FaceDetectionResult {
  status: 'detected' | 'no_face_detected' | 'multiple_faces' | 'not_implemented';
  /** Face mesh landmarks in image pixels (present only when exactly one face is detected). */
  landmarks?: Point[];
  boundingBox?: { x: number; y: number; width: number; height: number };
  message: string;
}

export interface EyeRegionResult {
  status: 'located' | 'rejected' | 'not_implemented' | 'skipped';
  message: string;
  landmarks?: Point[];
  rollDeg?: number;
  yawAsymmetry?: number;
  eyeOpenness?: number;
}

export interface PupilLocalizationResult {
  status: 'localized' | 'not_implemented' | 'skipped';
  message: string;
  geometry?: PupilGeometry;
}

/** "Left" and "right" are the patient's own eyes, assuming an unmirrored image. */
export interface PupilGeometry {
  rightPupil: Point;
  leftPupil: Point;
  nasalBridge: Point;
  pupilDistancePx: number;
  rightToBridgePx: number;
  leftToBridgePx: number;
  irisDiameterPx: number;
  faceWidthPx: number;
}

export interface IpdFrameMeasurement {
  binocularMm: number;
  leftMonocularMm: number;
  rightMonocularMm: number;
}

export interface IpdAggregateResult extends IpdFrameMeasurement {
  framesUsed: number;
  framesRejected: number;
  spreadMm: number;
  toleranceMm: number;
}

export interface ScaleCalibrationResult {
  status: 'calibrated' | 'calibration_unavailable';
  pixelsPerMm?: number;
  message: string;
}

export interface PipelineStageReport {
  stage: string;
  status: IpdPipelineStageStatus;
  detail: string;
}

export interface IpdPipelineOutcome {
  measurementAvailable: false;
  failureCategory:
    | 'quality_failed'
    | 'no_face_detected'
    | 'pose_rejected'
    | 'calibration_unavailable';
  headline: string;
  explanation: string;
  recoverySteps: string[];
  quality: QualityAssessmentResult;
  stages: PipelineStageReport[];
  /** Set when pupils were located and only the card calibration step remains. */
  geometry?: PupilGeometry;
}
