import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildConsentRecord,
  clearConsentRecord,
  DEFAULT_POLICY_VERSION,
  DEFAULT_STORAGE_KEY,
  readStoredConsent,
  saveConsentRecord,
} from '../dist/index.js';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => {
      map.set(k, v);
    },
    removeItem: (k) => {
      map.delete(k);
    },
  };
}

test('buildConsentRecord produces immutable POPIA record with ISO timestamp', () => {
  const fixed = new Date('2026-12-27T08:00:00.000Z');
  const rec = buildConsentRecord(
    { analytics: true, marketing: false },
    { informationOfficerEmail: 'contact@pantheondigital.co.za', now: fixed }
  );

  assert.equal(rec.necessary, true);
  assert.equal(rec.analytics, true);
  assert.equal(rec.marketing, false);
  assert.equal(rec.version, DEFAULT_POLICY_VERSION);
  assert.equal(rec.decidedAtIso, '2026-12-27T08:00:00.000Z');
  assert.equal(rec.informationOfficerEmail, 'contact@pantheondigital.co.za');
});

test('saveConsentRecord and readStoredConsent enforce policy version matching', () => {
  const storage = createMemoryStorage();
  const rec = buildConsentRecord({ analytics: false, marketing: false });

  assert.equal(saveConsentRecord(storage, rec), true);
  const loaded = readStoredConsent(storage);
  assert.deepEqual(loaded, rec);

  assert.equal(readStoredConsent(storage, DEFAULT_STORAGE_KEY, '2028.1'), null);

  clearConsentRecord(storage);
  assert.equal(readStoredConsent(storage), null);
});
