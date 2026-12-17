import { EyeRegionResult, Point, PupilLocalizationResult } from './types';

const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

/**
 * Reads iris centres (468 = patient's right, 473 = patient's left in an unmirrored image)
 * and the nasal bridge (midpoint of landmarks 168 and 6).
 */
export function localizePupilCentres(eyeResult: EyeRegionResult): PupilLocalizationResult {
  if (eyeResult.status === 'skipped' || eyeResult.status === 'rejected') {
    return { status: 'skipped', message: 'Pupil centres were not measured.' };
  }
  const lm = eyeResult.landmarks;
  if (!lm) {
    return {
      status: 'not_implemented',
      message: 'Pupil centres cannot be located; EyeCare AI never guesses coordinates.',
    };
  }

  const rightPupil = lm[468];
  const leftPupil = lm[473];
  const nasalBridge = { x: (lm[168].x + lm[6].x) / 2, y: (lm[168].y + lm[6].y) / 2 };
  const pupilDistancePx = dist(rightPupil, leftPupil);
  // Project the bridge onto the pupil-to-pupil line so the two halves add up to the total.
  const t =
    ((nasalBridge.x - rightPupil.x) * (leftPupil.x - rightPupil.x) +
      (nasalBridge.y - rightPupil.y) * (leftPupil.y - rightPupil.y)) /
    pupilDistancePx;

  return {
    status: 'localized',
    message: 'Iris centres and nasal bridge located.',
    geometry: {
      rightPupil,
      leftPupil,
      nasalBridge,
      pupilDistancePx,
      rightToBridgePx: t,
      leftToBridgePx: pupilDistancePx - t,
      // Horizontal iris diameter, averaged over both eyes.
      irisDiameterPx: (dist(lm[469], lm[471]) + dist(lm[474], lm[476])) / 2,
      faceWidthPx: dist(lm[234], lm[454]),
    },
  };
}
