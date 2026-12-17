import test from 'node:test';
import assert from 'node:assert/strict';
import { score, type Protocol } from '../rules/colorVisionProtocol.ts';

// Made-up numbers to exercise the logic only; not a clinical protocol.
const p: Protocol = {
  name: 't', version: 't',
  plates: ['a', 'b'].map((id) => ({ id, image: '', input: 'number' as const, classification: 't', expected: '1', alternatives: [] })),
  rules: { scoredPlateIds: ['a', 'b'], noFlagMinCorrect: 2, flagMaxCorrect: 0 },
};

test('colour vision scoring stays cautious', () => {
  const ok = { value: '1' };
  assert.equal(score(p, { a: ok, b: ok }, false).outcome, 'no_flags');
  assert.equal(score(p, { a: ok, b: ok }, true).examRecommended, true);
  assert.equal(score(p, { a: { cannot: true }, b: { cannot: true } }, false).outcome, 'possible_deficiency');
  assert.equal(score(p, { a: ok, b: { cannot: true } }, false).outcome, 'inconclusive');
  assert.equal(score(p, { a: ok }, false).outcome, 'inconclusive');
  assert.equal(score({ ...p, rules: null }, { a: ok, b: ok }, false).outcome, 'inconclusive');
});
