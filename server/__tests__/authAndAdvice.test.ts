import test from 'node:test';
import assert from 'node:assert/strict';
import { hashPassword, verifyPassword } from '../auth/store.ts';
import { getCareAdvice } from '../../src/services/careAdvice.ts';

const report = (over: object) =>
  ({ urgency: 'routine', redFlags: [], riskFlagsTriggered: [], symptomsReported: ['Itching'], ...over }) as never;

test('passwords are salted and verified', () => {
  const hash = hashPassword('correct-horse');
  assert.notEqual(hash, hashPassword('correct-horse'));
  assert.ok(verifyPassword('correct-horse', hash));
  assert.ok(!verifyPassword('wrong-password', hash));
});

test('care advice only for mild routine cases', () => {
  assert.equal(getCareAdvice(report({})).length, 1);
  assert.equal(getCareAdvice(report({ urgency: 'same_day' })).length, 0);
  assert.equal(getCareAdvice(report({ symptomsReported: ['Itching', 'Eye pain'] })).length, 0);
  assert.equal(getCareAdvice(report({ symptomsReported: ['Double images'] })).length, 0);
  assert.equal(getCareAdvice(report({ riskFlagsTriggered: ['Contact lens use'] })).length, 0);
});
