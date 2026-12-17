import test from 'node:test';
import assert from 'node:assert/strict';
import { detectEyeRegions } from '../../src/services/ipdPipeline/eyeRegionDetection.ts';
import { localizePupilCentres } from '../../src/services/ipdPipeline/pupilLocalization.ts';
import { assessScaleCalibration, crossCheckIris } from '../../src/services/ipdPipeline/scaleCalibration.ts';
import {
  aggregateMeasurements,
  computeFrameIpd,
} from '../../src/services/ipdPipeline/measurementCalculator.ts';

function face(overrides: Record<number, { x: number; y: number }> = {}) {
  const lm = Array.from({ length: 478 }, () => ({ x: 500, y: 400 }));
  const set: Record<number, [number, number]> = {
    468: [340, 300], 473: [660, 300], 168: [500, 300], 6: [500, 320], 1: [500, 420],
    234: [150, 350], 454: [850, 350],
    33: [300, 300], 133: [380, 300], 159: [340, 285], 145: [340, 315],
    362: [620, 300], 263: [700, 300], 386: [660, 285], 374: [660, 315],
    469: [370, 300], 471: [310, 300], 474: [690, 300], 476: [630, 300],
  };
  for (const [i, [x, y]] of Object.entries(set)) lm[Number(i)] = { x, y };
  for (const [i, p] of Object.entries(overrides)) lm[Number(i)] = p;
  return detectEyeRegions({ status: 'detected', landmarks: lm, message: '' });
}

test('card width converts pixels to millimetres', () => {
  const cal = assessScaleCalibration({ x: 0, y: 0 }, { x: 428, y: 0 });
  assert.equal(cal.pixelsPerMm, 5);
  const geometry = localizePupilCentres(face()).geometry!;
  const mm = computeFrameIpd(geometry, 5);
  assert.equal(mm.binocularMm, 64);
  assert.equal(mm.leftMonocularMm, 32);
  assert.equal(mm.rightMonocularMm, 32);
});

test('no card means no scale', () => {
  assert.equal(assessScaleCalibration().status, 'calibration_unavailable');
  assert.throws(() => computeFrameIpd(localizePupilCentres(face()).geometry!, 0));
});

test('iris cross-check only warns', () => {
  assert.equal(crossCheckIris(58.5, 5), null);
  assert.match(crossCheckIris(75, 5)!, /tilted/);
});

test('tilt, yaw and blink are rejected', () => {
  assert.equal(face().status, 'located');
  assert.equal(face({ 473: { x: 660, y: 340 } }).status, 'rejected');
  assert.equal(face({ 1: { x: 580, y: 420 } }).status, 'rejected');
  assert.equal(face({ 159: { x: 340, y: 312 } }).status, 'rejected');
});

test('averaging drops outliers and implausible values', () => {
  const f = (mm: number) => ({ binocularMm: mm, leftMonocularMm: mm / 2, rightMonocularMm: mm / 2 });
  const out = aggregateMeasurements([f(63), f(63.4), f(68)], 2)!;
  assert.equal(out.framesUsed, 2);
  assert.equal(out.framesRejected, 1);
  assert.ok(Math.abs(out.binocularMm - 63.2) < 1e-9);
  assert.ok(Math.abs(out.toleranceMm - 1.7) < 1e-9);
  assert.equal(aggregateMeasurements([f(40), f(85)]), null);
  assert.equal(aggregateMeasurements([f(63), f(90)], 2), null);
});
