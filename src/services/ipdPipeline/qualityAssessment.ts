import { PixelFrameInput, QualityAssessmentResult } from './types';

/**
 * Pure on-device frame quality & lighting analysis operating directly on RGBA pixel data.
 * Measures mean luminance, contrast spread, specular highlight clipping, and Laplacian edge sharpness.
 */
export function analyzeFrameQuality(frame: PixelFrameInput): QualityAssessmentResult {
  const { data, width, height } = frame;
  if (!width || !height || data.length < width * height * 4) {
    return {
      passed: false,
      issue: 'invalid_frame',
      meanLuminance: 0,
      contrastStdDev: 0,
      glareRatio: 0,
      sharpnessScore: 0,
      message: 'Captured frame did not contain readable pixel data.',
      recoveryTip: 'Retake the photograph or upload a clear JPEG/PNG image.',
    };
  }

  // Sample grid for responsive on-device speed on high-res mobile cameras
  const stepX = Math.max(1, Math.floor(width / 160));
  const stepY = Math.max(1, Math.floor(height / 160));

  const gridW = Math.floor(width / stepX);
  const gridH = Math.floor(height / stepY);
  const gray = new Float32Array(gridW * gridH);

  let sum = 0;
  let sumSq = 0;
  let brightCount = 0;
  let sampleCount = 0;

  for (let gy = 0; gy < gridH; gy++) {
    const py = gy * stepY;
    for (let gx = 0; gx < gridW; gx++) {
      const px = gx * stepX;
      const idx = (py * width + px) * 4;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      gray[gy * gridW + gx] = lum;
      sum += lum;
      sumSq += lum * lum;
      if (lum >= 245) brightCount++;
      sampleCount++;
    }
  }

  const meanLuminance = sum / Math.max(1, sampleCount);
  const variance = Math.max(0, sumSq / Math.max(1, sampleCount) - meanLuminance ** 2);
  const contrastStdDev = Math.sqrt(variance);
  const glareRatio = brightCount / Math.max(1, sampleCount);

  // Discrete Laplacian variance on center 60% ROI for focus sharpness
  const startX = Math.max(1, Math.floor(gridW * 0.2));
  const endX = Math.min(gridW - 2, Math.floor(gridW * 0.8));
  const startY = Math.max(1, Math.floor(gridH * 0.2));
  const endY = Math.min(gridH - 2, Math.floor(gridH * 0.8));

  let lapSum = 0;
  let lapSqSum = 0;
  let lapCount = 0;

  for (let y = startY; y <= endY; y++) {
    for (let x = startX; x <= endX; x++) {
      const c = gray[y * gridW + x];
      const lap =
        gray[(y - 1) * gridW + x] +
        gray[(y + 1) * gridW + x] +
        gray[y * gridW + (x - 1)] +
        gray[y * gridW + (x + 1)] -
        4 * c;
      lapSum += lap;
      lapSqSum += lap * lap;
      lapCount++;
    }
  }

  const lapMean = lapSum / Math.max(1, lapCount);
  const sharpnessScore = Math.max(
    0,
    lapSqSum / Math.max(1, lapCount) - lapMean ** 2
  );

  if (meanLuminance < 52) {
    return {
      passed: false,
      issue: 'insufficient_lighting',
      meanLuminance: Math.round(meanLuminance),
      contrastStdDev: Math.round(contrastStdDev),
      glareRatio: Math.round(glareRatio * 1000) / 1000,
      sharpnessScore: Math.round(sharpnessScore),
      message:
        'Image lighting is too dark to evaluate facial and eye contrast reliably.',
      recoveryTip:
        'Face a bright window or indoor room light evenly without backlighting, then retake.',
    };
  }

  if (glareRatio > 0.35 || meanLuminance > 228) {
    return {
      passed: false,
      issue: 'excessive_glare',
      meanLuminance: Math.round(meanLuminance),
      contrastStdDev: Math.round(contrastStdDev),
      glareRatio: Math.round(glareRatio * 1000) / 1000,
      sharpnessScore: Math.round(sharpnessScore),
      message:
        'Excessive glare or overexposure detected across the captured frame.',
      recoveryTip:
        'Step slightly out of direct harsh light and remove eyeglasses before retaking.',
    };
  }

  if (sharpnessScore < 18 || contrastStdDev < 12) {
    return {
      passed: false,
      issue: 'blurry',
      meanLuminance: Math.round(meanLuminance),
      contrastStdDev: Math.round(contrastStdDev),
      glareRatio: Math.round(glareRatio * 1000) / 1000,
      sharpnessScore: Math.round(sharpnessScore),
      message:
        'Image detail is too soft or blurry for reliable landmark inspection.',
      recoveryTip:
        'Wipe the camera lens, steady your phone ~40 cm away at eye level, and retake.',
    };
  }

  return {
    passed: true,
    issue: 'adequate',
    meanLuminance: Math.round(meanLuminance),
    contrastStdDev: Math.round(contrastStdDev),
    glareRatio: Math.round(glareRatio * 1000) / 1000,
    sharpnessScore: Math.round(sharpnessScore),
    message: 'Lighting, contrast, and edge sharpness met experimental pre-check thresholds.',
  };
}
