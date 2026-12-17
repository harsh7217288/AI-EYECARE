import { EyeRegionResult, FaceDetectionResult, Point } from './types';

export const MAX_ROLL_DEG = 5;
export const MAX_YAW_ASYMMETRY = 0.08;
export const MIN_EYE_OPENNESS = 0.18;

const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

/** Checks blink, head roll and head yaw using face mesh landmarks. */
export function detectEyeRegions(faceResult: FaceDetectionResult): EyeRegionResult {
  if (faceResult.status === 'no_face_detected' || faceResult.status === 'multiple_faces') {
    return { status: 'skipped', message: 'Skipped because exactly one face is required.' };
  }
  const lm = faceResult.landmarks;
  if (!lm || lm.length < 478) {
    return { status: 'not_implemented', message: 'Eye and iris landmarks are not available.' };
  }

  // Eye aspect ratio: lid gap divided by eye width.
  const eyeOpenness = Math.min(
    dist(lm[159], lm[145]) / dist(lm[33], lm[133]),
    dist(lm[386], lm[374]) / dist(lm[362], lm[263])
  );
  const rightIris = lm[468];
  const leftIris = lm[473];
  const rollDeg =
    (Math.atan2(leftIris.y - rightIris.y, Math.abs(leftIris.x - rightIris.x)) * 180) / Math.PI;
  // Nose tip should sit midway between the two sides of the face.
  const toRight = Math.abs(lm[1].x - lm[234].x);
  const toLeft = Math.abs(lm[454].x - lm[1].x);
  const yawAsymmetry = Math.abs(toRight - toLeft) / (toRight + toLeft);

  const problems: string[] = [];
  if (eyeOpenness < MIN_EYE_OPENNESS) problems.push('Open both eyes fully (no blinking).');
  if (Math.abs(rollDeg) > MAX_ROLL_DEG) problems.push('Level your head so your eyes are horizontal.');
  if (yawAsymmetry > MAX_YAW_ASYMMETRY) problems.push('Face the camera straight on.');

  return {
    status: problems.length ? 'rejected' : 'located',
    message: problems.length ? problems.join(' ') : 'Eyes open and head aligned.',
    landmarks: lm,
    rollDeg,
    yawAsymmetry,
    eyeOpenness,
  };
}
