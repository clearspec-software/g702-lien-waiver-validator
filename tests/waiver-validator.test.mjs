import test from 'node:test';
import assert from 'node:assert/strict';
import {
  STATUTORY_STATES,
  STATUTORY_STATE_CODES,
  WAIVER_TYPES,
  getStatutoryState,
  isStatutoryState,
  normalizeDate,
  validateLienWaiver
} from '../src/index.mjs';

function makeBaseWaiver(overrides = {}) {
  return {
    state: 'CA',
    waiverType: 'conditional_progress',
    claimantName: 'Pacific Mechanical Subcontractors LLC',
    customerName: 'Apex Commercial Builders, Inc.',
    ownerName: 'Bayview Medical Center LP',
    jobLocation: '450 Sutter St, San Francisco, CA 94108',
    signerName: 'Jordan Alvarez',
    throughDate: '2026-10-31',
    periodTo: '2026-10-31',
    amount: '$42,350.00',
    expectedPaymentDue: '$42,350.00',
    ...overrides
  };
}

test('1. Registry exposes all 12 US statutory lien waiver states', () => {
  assert.equal(STATUTORY_STATE_CODES.length, 12);
  assert.deepEqual(
    [...STATUTORY_STATE_CODES].sort(),
    ['AZ', 'CA', 'FL', 'GA', 'MA', 'MI', 'MO', 'MS', 'NV', 'TX', 'UT', 'WY']
  );
  for (const code of STATUTORY_STATE_CODES) {
    assert.equal(isStatutoryState(code), true);
    const spec = getStatutoryState(code.toLowerCase());
    assert.ok(spec, `Missing spec for ${code}`);
    for (const type of WAIVER_TYPES) {
      assert.ok(spec.citations[type], `Missing citation for ${code}/${type}`);
      assert.ok(spec.headings[type], `Missing heading for ${code}/${type}`);
    }
  }
  assert.equal(isStatutoryState('NY'), false);
  assert.equal(getStatutoryState('ZZ'), null);
});

test('2. Validates all 12 statutory states cleanly when state-specific requirements are met', () => {
  const stateExtras = {
    CA: {},
    TX: {},
    FL: {},
    GA: { includeWitnessBlock: true, affidavitDeadlineAcknowledged: true },
    AZ: {},
    MI: { claimantPhone: '(313) 555-0190' },
    MO: {},
    MS: { includeWitnessBlock: true, affidavitDeadlineAcknowledged: true },
    NV: {},
    UT: { parcelOrRegistryId: 'SCR-UT-2026-8841' },
    WY: { includeNotaryBlock: true },
    MA: { perjuryClauseIncluded: true }
  };

  for (const code of STATUTORY_STATE_CODES) {
    const res = validateLienWaiver(
      makeBaseWaiver({
        state: code,
        noticeText: STATUTORY_STATES[code].conditionalNotice,
        ...stateExtras[code]
      })
    );
    assert.equal(res.valid, true, `Expected ${code} to pass, got: ${JSON.stringify(res.errors)}`);
    assert.equal(res.state, code);
    assert.equal(res.citation, STATUTORY_STATES[code].citations.conditional_progress);
  }
});

test('3. Validates all 4 waiver types (conditional/unconditional x progress/final)', () => {
  const cp = validateLienWaiver(makeBaseWaiver({ waiverType: 'conditional_progress' }));
  assert.equal(cp.valid, true);
  assert.equal(cp.citation, 'Cal. Civ. Code § 8132');

  const up = validateLienWaiver(
    makeBaseWaiver({
      waiverType: 'unconditional_progress',
      fundsClearedConfirmed: true,
      noticeText: STATUTORY_STATES.CA.unconditionalNotice
    })
  );
  assert.equal(up.valid, true);
  assert.equal(up.citation, 'Cal. Civ. Code § 8134');

  const cf = validateLienWaiver(
    makeBaseWaiver({
      waiverType: 'conditional_final',
      throughDate: undefined,
      remainingBalanceCents: 0
    })
  );
  assert.equal(cf.valid, true);
  assert.equal(cf.citation, 'Cal. Civ. Code § 8136');

  const uf = validateLienWaiver(
    makeBaseWaiver({
      waiverType: 'unconditional_final',
      throughDate: undefined,
      remainingBalanceCents: 0,
      fundsClearedConfirmed: true
    })
  );
  assert.equal(uf.valid, true);
  assert.equal(uf.citation, 'Cal. Civ. Code § 8138');
});

test('4. Rejects unsupported non-statutory state and invalid waiverType', () => {
  const res = validateLienWaiver(makeBaseWaiver({ state: 'NY', waiverType: 'partial_magic' }));
  assert.equal(res.valid, false);
  const codes = res.errors.map((e) => e.code);
  assert.ok(codes.includes('WAIVER_UNSUPPORTED_STATE'));
  assert.ok(codes.includes('WAIVER_INVALID_TYPE'));
});

test('5. Rejects missing required party and job identification fields', () => {
  const res = validateLienWaiver(
    makeBaseWaiver({
      claimantName: '   ',
      customerName: '',
      ownerName: '',
      jobLocation: '',
      signerName: ''
    })
  );
  assert.equal(res.valid, false);
  const missingFields = res.errors.filter((e) => e.code === 'WAIVER_MISSING_FIELD').map((e) => e.field);
  assert.deepEqual(
    missingFields.sort(),
    ['claimantName', 'customerName', 'jobLocation', 'ownerName', 'signerName']
  );
});

test('6. Validates amount integer cents and rejects malformed or negative amounts', () => {
  const badAmt = validateLienWaiver(makeBaseWaiver({ amount: 'not-a-dollar', expectedPaymentDue: undefined }));
  assert.equal(badAmt.valid, false);
  assert.ok(badAmt.errors.some((e) => e.code === 'WAIVER_INVALID_AMOUNT'));

  const negAmt = validateLienWaiver(makeBaseWaiver({ amount: '-$125.00', expectedPaymentDue: undefined }));
  assert.equal(negAmt.valid, false);
  assert.ok(negAmt.errors.some((e) => e.code === 'WAIVER_NEGATIVE_AMOUNT'));

  const exactCents = validateLienWaiver(makeBaseWaiver({ amountCents: 4235000, expectedPaymentDueCents: 4235000 }));
  assert.equal(exactCents.valid, true);
  assert.equal(exactCents.normalized.amountFormatted, '$42,350.00');
});

test('7. Catches $0.01 penny-sync mismatch between waiver amount and G702 Line 8', () => {
  const res = validateLienWaiver(
    makeBaseWaiver({
      amount: '$42,350.01',
      expectedPaymentDue: '$42,350.00'
    })
  );
  assert.equal(res.valid, false);
  const err = res.errors.find((e) => e.code === 'WAIVER_PENNY_SYNC_MISMATCH');
  assert.ok(err);
  assert.equal(err.diffCents, 1);
});

test('8. Validates calendar dates and rejects impossible dates like 2026-02-30', () => {
  assert.deepEqual(normalizeDate('10/31/2026'), { valid: true, iso: '2026-10-31' });
  assert.equal(normalizeDate('2026-02-30').valid, false);
  assert.equal(normalizeDate('2026-13-01').valid, false);

  const res = validateLienWaiver(makeBaseWaiver({ throughDate: '2026-02-30', periodTo: '2026-02-28' }));
  assert.equal(res.valid, false);
  assert.ok(res.errors.some((e) => e.code === 'WAIVER_INVALID_DATE' && e.field === 'throughDate'));
});

test('9. Enforces mandatory throughDate on progress waivers and periodTo alignment', () => {
  const missing = validateLienWaiver(makeBaseWaiver({ throughDate: '' }));
  assert.equal(missing.valid, false);
  assert.ok(missing.errors.some((e) => e.code === 'WAIVER_MISSING_THROUGH_DATE'));

  const mismatch = validateLienWaiver(makeBaseWaiver({ throughDate: '2026-10-15', periodTo: '2026-10-31' }));
  assert.equal(mismatch.valid, false);
  assert.ok(mismatch.errors.some((e) => e.code === 'WAIVER_THROUGH_DATE_MISMATCH'));
});

test('10. Rejects altered statutory wording or missing mandatory statutory notice keywords', () => {
  const altered = validateLienWaiver(makeBaseWaiver({ statutoryWordingIntact: false }));
  assert.equal(altered.valid, false);
  assert.ok(altered.errors.some((e) => e.code === 'WAIVER_STATUTORY_WORDING_ALTERED'));

  const missingNotice = validateLienWaiver(
    makeBaseWaiver({
      state: 'CA',
      waiverType: 'unconditional_progress',
      fundsClearedConfirmed: true,
      noticeText: 'Generic custom contractor waiver text without statutory warning.'
    })
  );
  assert.equal(missingNotice.valid, false);
  assert.ok(missingNotice.errors.some((e) => e.code === 'WAIVER_MISSING_STATUTORY_NOTICE'));
});

test('11. Enforces Wyoming mandatory notary gate (Wyo. Stat. Ann. § 29-10-101)', () => {
  const failWy = validateLienWaiver(makeBaseWaiver({ state: 'WY' }));
  assert.equal(failWy.valid, false);
  assert.ok(failWy.errors.some((e) => e.code === 'WAIVER_WY_NOTARY_REQUIRED'));

  const passWy = validateLienWaiver(makeBaseWaiver({ state: 'WY', includeNotaryBlock: true }));
  assert.equal(passWy.valid, true);
});

test('12. Enforces Georgia 90-day and Mississippi 60-day witness & affidavit warnings', () => {
  const failGa = validateLienWaiver(makeBaseWaiver({ state: 'GA' }));
  assert.equal(failGa.valid, false);
  assert.ok(failGa.errors.some((e) => e.code === 'WAIVER_GA_WITNESS_REQUIRED'));
  assert.ok(failGa.warnings.some((w) => w.code === 'WAIVER_AFFIDAVIT_WINDOW_WARNING'));

  const failMs = validateLienWaiver(makeBaseWaiver({ state: 'MS' }));
  assert.equal(failMs.valid, false);
  assert.ok(failMs.errors.some((e) => e.code === 'WAIVER_MS_WITNESS_REQUIRED'));
  assert.ok(failMs.warnings.some((w) => w.code === 'WAIVER_AFFIDAVIT_WINDOW_WARNING'));
});

test('13. Enforces Michigan claimant phone and Massachusetts perjury attestation', () => {
  const failMi = validateLienWaiver(makeBaseWaiver({ state: 'MI' }));
  assert.equal(failMi.valid, false);
  assert.ok(failMi.errors.some((e) => e.code === 'WAIVER_MI_PHONE_REQUIRED'));

  const failMa = validateLienWaiver(makeBaseWaiver({ state: 'MA', perjuryClauseIncluded: false }));
  assert.equal(failMa.valid, false);
  assert.ok(failMa.errors.some((e) => e.code === 'WAIVER_MA_PERJURY_REQUIRED'));
});

test('14. Blocks premature Final Waiver when remaining contract balance > $0', () => {
  const res = validateLienWaiver(
    makeBaseWaiver({
      waiverType: 'conditional_final',
      remainingBalance: '$15,000.00'
    })
  );
  assert.equal(res.valid, false);
  assert.ok(res.errors.some((e) => e.code === 'WAIVER_PREMATURE_FINAL'));
});

test('15. Blocks Unconditional Waiver unless fundsClearedConfirmed is true', () => {
  const res = validateLienWaiver(
    makeBaseWaiver({
      waiverType: 'unconditional_progress',
      fundsClearedConfirmed: false
    })
  );
  assert.equal(res.valid, false);
  assert.ok(res.errors.some((e) => e.code === 'WAIVER_UNCONDITIONAL_UNCONFIRMED'));
});

test('16. Emits Texas HB 2237 optional notary advisory when notary block is enabled', () => {
  const res = validateLienWaiver(
    makeBaseWaiver({
      state: 'TX',
      includeNotaryBlock: true
    })
  );
  assert.equal(res.valid, true);
  assert.ok(res.warnings.some((w) => w.code === 'WAIVER_TX_NOTARY_OPTIONAL'));
});
