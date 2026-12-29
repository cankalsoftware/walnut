/**
 * Content: Unit tests for pure IP-origin KVKK (TR) vs UK GDPR / PECR consent policy.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  CONSENT_POLICY_VERSION,
  createConsentRecord,
  getJurisdictionCopy,
  inferCountryCodeFromLocale,
  parseStoredConsentRecord,
  resolveJurisdictionFromCountryCode,
} from '../src/domain/privacy/consentPolicy.ts';

test('resolveJurisdictionFromCountryCode maps TR to KVKK and UK/others to UK GDPR', () => {
  assert.equal(resolveJurisdictionFromCountryCode('TR'), 'TR_KVKK');
  assert.equal(resolveJurisdictionFromCountryCode('  tr  '), 'TR_KVKK');
  assert.equal(resolveJurisdictionFromCountryCode('GB'), 'UK_GDPR');
  assert.equal(resolveJurisdictionFromCountryCode('UK'), 'UK_GDPR');
  assert.equal(resolveJurisdictionFromCountryCode('US'), 'UK_GDPR');
  assert.equal(resolveJurisdictionFromCountryCode(null), 'UK_GDPR');
  assert.equal(resolveJurisdictionFromCountryCode(undefined), 'UK_GDPR');
});

test('inferCountryCodeFromLocale parses device locale for offline fallback', () => {
  assert.equal(inferCountryCodeFromLocale('tr-TR'), 'TR');
  assert.equal(inferCountryCodeFromLocale('tr_TR'), 'TR');
  assert.equal(inferCountryCodeFromLocale('tr'), 'TR');
  assert.equal(inferCountryCodeFromLocale('en-GB'), 'GB');
  assert.equal(inferCountryCodeFromLocale('en-US'), 'US');
  assert.equal(inferCountryCodeFromLocale(''), null);
  assert.equal(inferCountryCodeFromLocale(undefined), null);
});

test('getJurisdictionCopy provides compliant TR KVKK and UK GDPR disclosures', () => {
  const trCopy = getJurisdictionCopy('TR_KVKK');
  assert.match(trCopy.badge, /KVKK/);
  assert.match(trCopy.summary, /6698/);
  assert.match(trCopy.analyticsLabel, /Açık Rıza/);
  assert.match(trCopy.rightsHeading, /Madde 11/);

  const ukCopy = getJurisdictionCopy('UK_GDPR');
  assert.match(ukCopy.badge, /UK GDPR/);
  assert.match(ukCopy.summary, /PECR/);
  assert.match(ukCopy.authorityNotice, /ICO/);
});

test('createConsentRecord & parseStoredConsentRecord enforce defaults and schema version', () => {
  const record = createConsentRecord({
    jurisdiction: 'TR_KVKK',
    source: 'ip_geo',
    countryCode: 'tr',
    nowMs: 1_750_000_000_000,
  });
  assert.equal(record.version, CONSENT_POLICY_VERSION);
  assert.equal(record.countryCode, 'TR');
  assert.equal(record.strictlyNecessary, true);
  assert.equal(record.analyticsTelemetry, false);
  assert.equal(record.orchardLocationCalibration, false);

  const parsed = parseStoredConsentRecord(
    JSON.stringify({ ...record, strictlyNecessary: false })
  );
  assert.ok(parsed);
  assert.equal(parsed.strictlyNecessary, true);
  assert.equal(parsed.jurisdiction, 'TR_KVKK');

  assert.equal(
    parseStoredConsentRecord(JSON.stringify({ ...record, version: 'old' })),
    null
  );
  assert.equal(parseStoredConsentRecord('not-json'), null);
  assert.equal(parseStoredConsentRecord(null), null);
});
