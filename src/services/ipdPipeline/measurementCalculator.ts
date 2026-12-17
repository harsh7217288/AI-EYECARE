import { IpdDemoMeasurement } from '../../types/eyecare';
import { detectEyeRegions } from './eyeRegionDetection';
import { detectFaceRegion } from './faceDetection';
import { localizePupilCentres } from './pupilLocalization';
import { analyzeFrameQuality } from './qualityAssessment';
import { assessScaleCalibration } from './scaleCalibration';
import {
  IpdAggregateResult,
  IpdFrameMeasurement,
  IpdPipelineOutcome,
  PupilGeometry,
  PipelineStageReport,
  PixelFrameInput,
} from './types';

export async function runIpdMeasurementPipeline(params: {
  frame: PixelFrameInput;
  imageSource?: CanvasImageSource | null;
}): Promise<IpdPipelineOutcome> {
  const quality = analyzeFrameQuality(params.frame);
  const stages: PipelineStageReport[] = [
    {
      stage: '1. Image quality & lighting check',
      status: quality.passed ? 'passed' : 'failed',
      detail: `${quality.message} (Brightness: ${quality.meanLuminance}/255, Contrast: ${quality.contrastStdDev}, Sharpness: ${quality.sharpnessScore})`,
    },
  ];

  if (!quality.passed) {
    stages.push(
      {
        stage: '2. Face detection',
        status: 'skipped',
        detail: 'Skipped until lighting/sharpness pre-check passes.',
      },
      {
        stage: '3. Eye landmark & pupil localisation',
        status: 'skipped',
        detail: 'Skipped until frame quality passes.',
      },
      {
        stage: '4. Scale calibration & IPD calculation',
        status: 'skipped',
        detail: 'Skipped until frame quality passes.',
      }
    );

    return {
      measurementAvailable: false,
      failureCategory: 'quality_failed',
      headline: 'Frame did not pass quality pre-check',
      explanation: quality.message,
      recoverySteps: [
        quality.recoveryTip ||
          'Improve frontal lighting, hold the camera steady, and retake.',
        'Alternatively, open Demonstration Mode below to preview how simulated output cards work.',
      ],
      quality,
      stages,
    };
  }

  const face = await detectFaceRegion(params.imageSource);
  stages.push({
    stage: '2. Face detection',
    status:
      face.status === 'detected'
        ? 'passed'
        : face.status === 'not_implemented'
          ? 'not_implemented'
          : 'failed',
    detail: face.message,
  });

  if (face.status === 'no_face_detected' || face.status === 'multiple_faces') {
    stages.push(
      {
        stage: '3. Eye landmark & pupil localisation',
        status: 'skipped',
        detail: 'Skipped because exactly one face is required.',
      },
      {
        stage: '4. Scale calibration & IPD calculation',
        status: 'skipped',
        detail: 'Skipped because exactly one face is required.',
      }
    );

    return {
      measurementAvailable: false,
      failureCategory: 'no_face_detected',
      headline:
        face.status === 'multiple_faces'
          ? 'More than one face in the frame'
          : 'No face detected in captured image',
      explanation: face.message,
      recoverySteps: [
        'Make sure only your face is in view, centred, with both eyes clearly open.',
        'Remove sunglasses or glasses and retake the photo.',
      ],
      quality,
      stages,
    };
  }

  const eyeRegions = detectEyeRegions(face);
  const pupils = localizePupilCentres(eyeRegions);
  const calibration = assessScaleCalibration();

  stages.push(
    {
      stage: '3. Eye landmark & pupil localisation',
      status:
        pupils.status === 'localized'
          ? 'passed'
          : eyeRegions.status === 'rejected'
            ? 'failed'
            : 'not_implemented',
      detail: `${eyeRegions.message} ${pupils.message}`,
    },
    {
      stage: '4. Scale calibration & IPD calculation',
      status: 'calibration_unavailable',
      detail: calibration.message,
    }
  );

  if (eyeRegions.status === 'rejected') {
    return {
      measurementAvailable: false,
      failureCategory: 'pose_rejected',
      headline: 'Head position or eyes need adjusting',
      explanation: eyeRegions.message,
      recoverySteps: ['Look straight at the camera with your head level and eyes open, then retake.'],
      quality,
      stages,
    };
  }

  const located = pupils.geometry !== undefined;
  return {
    measurementAvailable: false,
    failureCategory: 'calibration_unavailable',
    headline: located
      ? 'Pupils located. Mark the card to set the scale'
      : 'Pupil localisation unavailable for this frame',
    explanation: located
      ? 'No millimetre value is shown until you confirm the edges of a real reference card.'
      : 'The on-device face model could not run, so no measurement can be made. EyeCare AI never guesses millimetres.',
    recoverySteps: located
      ? ['Drag both markers onto the two short edges of the card, then confirm.']
      : [
          'Check your connection for the first model load and retake.',
          'Visit an optician for a calibrated pupillometer measurement.',
        ],
    quality,
    stages,
    geometry: pupils.geometry,
  };
}

const MIN_IPD_MM = 45;
const MAX_IPD_MM = 80;
const OUTLIER_MM = 1.5;
const BASE_TOLERANCE_MM = 1.5;

export function computeFrameIpd(
  geometry: PupilGeometry,
  pixelsPerMm: number
): IpdFrameMeasurement {
  if (!Number.isFinite(pixelsPerMm) || pixelsPerMm <= 0) {
    throw new Error('A positive card-based scale is required.');
  }
  return {
    binocularMm: geometry.pupilDistancePx / pixelsPerMm,
    leftMonocularMm: geometry.leftToBridgePx / pixelsPerMm,
    rightMonocularMm: geometry.rightToBridgePx / pixelsPerMm,
  };
}

export function isPlausibleIpd(mm: number): boolean {
  return mm >= MIN_IPD_MM && mm <= MAX_IPD_MM;
}

const mean = (values: number[]) => values.reduce((a, b) => a + b, 0) / values.length;

function median(values: number[]): number {
  const v = [...values].sort((a, b) => a - b);
  const mid = Math.floor(v.length / 2);
  return v.length % 2 ? v[mid] : (v[mid - 1] + v[mid]) / 2;
}

/**
 * Averages frames after dropping implausible values and outliers from the median.
 * Returns null when fewer than `minFrames` survive.
 */
export function aggregateMeasurements(
  frames: IpdFrameMeasurement[],
  minFrames = 1
): IpdAggregateResult | null {
  const plausible = frames.filter((f) => isPlausibleIpd(f.binocularMm));
  if (plausible.length === 0) return null;
  const centre = median(plausible.map((f) => f.binocularMm));
  const used = plausible.filter((f) => Math.abs(f.binocularMm - centre) <= OUTLIER_MM);
  if (used.length < minFrames) return null;

  const values = used.map((f) => f.binocularMm);
  const spreadMm = Math.max(...values) - Math.min(...values);
  return {
    binocularMm: mean(values),
    leftMonocularMm: mean(used.map((f) => f.leftMonocularMm)),
    rightMonocularMm: mean(used.map((f) => f.rightMonocularMm)),
    framesUsed: used.length,
    framesRejected: frames.length - used.length,
    spreadMm,
    // A single frame has no repeatability evidence, so widen its range.
    toleranceMm: BASE_TOLERANCE_MM + (used.length > 1 ? spreadMm / 2 : 0.5),
  };
}

export function createSimulatedIpdDemo(): IpdDemoMeasurement {
  return {
    binocularMm: 62.5,
    leftHalfMm: 31.0,
    rightHalfMm: 31.5,
    confidenceLabel:
      'Simulated demonstration only — NOT a real patient measurement; unsuitable for ordering spectacles',
    capturedAt: new Date().toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
    }),
    isSimulated: true,
  };
}
