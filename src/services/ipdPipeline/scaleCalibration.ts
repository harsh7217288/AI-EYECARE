import { PixelFrameInput, Point, ScaleCalibrationResult } from './types';

/** ISO/IEC 7810 ID-1 card width. */
export const CARD_WIDTH_MM = 85.6;
const IRIS_MM = 11.7;
const IRIS_TOLERANCE_MM = 0.5;
const MIN_CARD_PX = 100;

/**
 * Scale comes only from the two card edge points the person confirms.
 * With no points there is no scale.
 */
export function assessScaleCalibration(left?: Point, right?: Point): ScaleCalibrationResult {
  const widthPx = left && right ? Math.hypot(right.x - left.x, right.y - left.y) : 0;
  if (widthPx < MIN_CARD_PX) {
    return {
      status: 'calibration_unavailable',
      message: 'Millimetre scale needs both edges of a physical ID-1 card (85.60 mm) marked.',
    };
  }
  return {
    status: 'calibrated',
    pixelsPerMm: widthPx / CARD_WIDTH_MM,
    message: 'Scale set from the confirmed card width.',
  };
}

/** Plausibility warning only. Iris size is never used as the scale. */
export function crossCheckIris(irisDiameterPx: number, pixelsPerMm: number): string | null {
  const irisMm = irisDiameterPx / pixelsPerMm;
  if (Math.abs(irisMm - IRIS_MM) <= IRIS_TOLERANCE_MM) return null;
  return `Your iris reads ${irisMm.toFixed(1)} mm against a typical ${IRIS_MM} mm. The card may be tilted, away from your face, or the markers may be off. Check them or retake.`;
}

/**
 * Suggests the card's two short edges: the strongest vertical edge on each side of
 * the nose, below the eyes. Returns null when nothing clear is found, and the
 * suggestion must still be confirmed by the person.
 */
export function suggestCardEdges(
  frame: PixelFrameInput,
  centre: Point,
  faceWidthPx: number
): [Point, Point] | null {
  const { data, width, height } = frame;
  const y0 = Math.max(0, Math.round(centre.y + faceWidthPx * 0.2));
  const y1 = Math.min(height - 1, Math.round(centre.y + faceWidthPx * 0.65));
  if (y1 - y0 < 10) return null;

  const luma = (x: number, y: number) => {
    const i = (y * width + x) * 4;
    return 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
  };

  const strongest = (from: number, to: number) => {
    let best = { x: -1, score: 0, y: 0 };
    for (let x = Math.max(1, Math.round(from)); x <= Math.min(width - 2, Math.round(to)); x++) {
      let hits = 0;
      let sumY = 0;
      for (let y = y0; y <= y1; y += 2) {
        if (Math.abs(luma(x + 1, y) - luma(x - 1, y)) > 30) {
          hits++;
          sumY += y;
        }
      }
      if (hits > best.score) best = { x, score: hits, y: sumY / hits };
    }
    // Require an edge covering a reasonable share of the search band.
    return best.score >= ((y1 - y0) / 2) * 0.3 ? best : null;
  };

  const l = strongest(centre.x - faceWidthPx * 0.45, centre.x - faceWidthPx * 0.2);
  const r = strongest(centre.x + faceWidthPx * 0.2, centre.x + faceWidthPx * 0.45);
  if (!l || !r) return null;
  const y = (l.y + r.y) / 2;
  return [
    { x: l.x, y },
    { x: r.x, y },
  ];
}
