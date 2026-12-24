import assert from 'node:assert/strict';
import test from 'node:test';
import {
  assertValidOptionalHarvestMoisturePct,
  parseOptionalHarvestMoistureInput,
  validateHarvestMoisturePct,
  validateSoilMoisturePct,
} from '../src/domain/contracts/moisture.ts';

test('validateHarvestMoisturePct classifies walnut storage bands accurately', () => {
  assert.deepEqual(validateHarvestMoisturePct(7.5), {
    valid: true,
    value: 7.5,
    storageBand: 'dry_safe',
  });
  assert.deepEqual(validateHarvestMoisturePct(9.2), {
    valid: true,
    value: 9.2,
    storageBand: 'borderline',
  });
  assert.deepEqual(validateHarvestMoisturePct(14), {
    valid: true,
    value: 14,
    storageBand: 'mold_risk',
  });
});

test('validateHarvestMoisturePct rejects zero, negative, >100, and non-finite values', () => {
  for (const invalid of [0, -3, 100.1, Number.NaN, Number.POSITIVE_INFINITY]) {
    const res = validateHarvestMoisturePct(invalid);
    assert.equal(res.valid, false, `Expected ${invalid} to be rejected`);
  }
});

test('parseOptionalHarvestMoistureInput handles blank inputs and rejects bad strings', () => {
  assert.deepEqual(parseOptionalHarvestMoistureInput(undefined), { value: undefined });
  assert.deepEqual(parseOptionalHarvestMoistureInput(''), { value: undefined });
  assert.deepEqual(parseOptionalHarvestMoistureInput('  '), { value: undefined });
  assert.equal(parseOptionalHarvestMoistureInput('7.2').value, 7.2);
  assert.equal(typeof parseOptionalHarvestMoistureInput('abc').error, 'string');
  assert.equal(typeof parseOptionalHarvestMoistureInput('105').error, 'string');
});

test('assertValidOptionalHarvestMoisturePct throws PERMANENT_VALIDATION for invalid values', () => {
  assert.equal(assertValidOptionalHarvestMoisturePct(undefined), undefined);
  assert.equal(assertValidOptionalHarvestMoisturePct(null), undefined);
  assert.equal(assertValidOptionalHarvestMoisturePct(8), 8);
  assert.throws(
    () => assertValidOptionalHarvestMoisturePct(120, 'PERMANENT_VALIDATION'),
    /PERMANENT_VALIDATION/
  );
  assert.throws(
    () => assertValidOptionalHarvestMoisturePct('7.5', 'PERMANENT_VALIDATION'),
    /PERMANENT_VALIDATION/
  );
});

test('validateSoilMoisturePct classifies dry, optimal, and saturated bands', () => {
  assert.deepEqual(validateSoilMoisturePct(50), { valid: true, band: 'dry' });
  assert.deepEqual(validateSoilMoisturePct(65), { valid: true, band: 'optimal' });
  assert.deepEqual(validateSoilMoisturePct(80), { valid: true, band: 'saturated' });
  assert.equal(validateSoilMoisturePct(-1).valid, false);
  assert.equal(validateSoilMoisturePct(101).valid, false);
});
