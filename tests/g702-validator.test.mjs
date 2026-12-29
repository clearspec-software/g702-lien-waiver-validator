import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeRetainageCents,
  formatCents,
  parseRateToBps,
  parseToCents,
  validateG702
} from '../src/index.mjs';

function makeBalancedG702(overrides = {}) {
  return {
    originalContractSum: '$100,000.00',
    netChangeOrders: '$10,000.00',
    contractSumToDate: '$110,000.00',
    totalCompletedAndStored: '$50,000.00',
    retainageRate: 10,
    totalRetainage: '$5,000.00',
    totalEarnedLessRetainage: '$45,000.00',
    lessPreviousCertificates: '$20,000.00',
    currentPaymentDue: '$25,000.00',
    balanceToFinish: '$65,000.00',
    ...overrides
  };
}

test('17. parseToCents handles USD formats, accounting parens, trailing minus, zero-dash, and rejects garbage', () => {
  assert.equal(parseToCents('$185,400.00'), 18540000);
  assert.equal(parseToCents('($14,250.50)'), -1425050);
  assert.equal(parseToCents('$14,250.00-'), -1425000);
  assert.equal(parseToCents('$ -'), 0);
  assert.equal(parseToCents(19.99), 1999);
  assert.equal(parseToCents(0), 0);
  assert.equal(parseToCents('abc'), null);
  assert.equal(parseToCents(''), null);
  assert.equal(parseToCents(Number.NaN), null);
  assert.equal(parseToCents(Number.POSITIVE_INFINITY), null);
  assert.equal(parseToCents('12,34.56'), null);
});

test('18. formatCents formats positive, negative, and zero cents cleanly without -$0.00', () => {
  assert.equal(formatCents(18540000), '$185,400.00');
  assert.equal(formatCents(-60025), '-$600.25');
  assert.equal(formatCents(-0), '$0.00');
  assert.equal(formatCents(5), '$0.05');
});

test('19. parseRateToBps and computeRetainageCents use exact half-up integer-cent math', () => {
  assert.equal(parseRateToBps('10%'), 1000);
  assert.equal(parseRateToBps(7.5), 750);
  assert.equal(parseRateToBps(-1), null);
  assert.equal(parseRateToBps(105), null);
  // $33,333.35 * 10% = $3,333.335 -> half-up rounds to $3,333.34 (333334 cents)
  assert.equal(computeRetainageCents(3333335, 1000), 333334);
  // $100.05 * 5% = $5.0025 -> rounds to $5.00 (500 cents)
  assert.equal(computeRetainageCents(10005, 500), 500);
});

test('20. Validates a balanced AIA G702 pay application with zero errors', () => {
  const res = validateG702(makeBalancedG702());
  assert.equal(res.valid, true);
  assert.equal(res.errors.length, 0);
  assert.equal(res.summary.line3ContractSumToDate, '$110,000.00');
  assert.equal(res.summary.line8CurrentPaymentDue, '$25,000.00');
  assert.equal(res.summary.line9BalanceToFinish, '$65,000.00');
});

test('21. Supports separate workCompleted and storedMaterials retainage rates (Line 5a + 5b)', () => {
  const res = validateG702({
    originalContractSum: '$200,000.00',
    netChangeOrders: '$0.00',
    contractSumToDate: '$200,000.00',
    workCompleted: '$80,000.00',
    storedMaterials: '$20,000.00',
    totalCompletedAndStored: '$100,000.00',
    workRetainageRate: 10, // $8,000.00
    storedRetainageRate: 5, // $1,000.00
    totalRetainage: '$9,000.00',
    totalEarnedLessRetainage: '$91,000.00',
    lessPreviousCertificates: '$40,000.00',
    currentPaymentDue: '$51,000.00',
    balanceToFinish: '$109,000.00'
  });
  assert.equal(res.valid, true);
  assert.equal(res.expected.line5TotalRetainageCents, 900000);
  assert.equal(res.expected.line8CurrentPaymentDueCents, 5100000);
});

test('22. Catches Excel $0.01 floating-point retainage drift on Line 5', () => {
  const res = validateG702({
    originalContractSum: '$100,000.00',
    netChangeOrders: '$0.00',
    contractSumToDate: '$100,000.00',
    totalCompletedAndStored: '$33,333.35',
    retainageRate: 10,
    totalRetainage: '$3,333.33', // Off by -$0.01 from exact half-up $3,333.34
    totalEarnedLessRetainage: '$30,000.02',
    lessPreviousCertificates: '$10,000.00',
    currentPaymentDue: '$20,000.02',
    balanceToFinish: '$69,999.98'
  });
  assert.equal(res.valid, false);
  const retErr = res.errors.find((e) => e.code === 'G702_LINE5_RETAINAGE_MISMATCH');
  assert.ok(retErr);
  assert.equal(retErr.diffCents, -1);
  assert.equal(retErr.expectedCents, 333334);
  assert.equal(res.diffs.line5DiffCents, -1);
});

test('23. Catches Excel $0.02 cumulative retainage drift across G703 SOV lines', () => {
  const res = validateG702({
    originalContractSum: '$100,000.00',
    netChangeOrders: '$0.00',
    contractSumToDate: '$100,000.00',
    retainageRate: 10,
    sovLines: [
      {
        itemNumber: '01',
        description: 'Mobilization',
        scheduledValue: '$50,000.00',
        previousApplications: '$10,000.00',
        thisPeriodWork: '$23,333.35',
        storedMaterials: '$0.00',
        reportedRetainage: '$3,333.33' // Exact is $3,333.34 (-$0.01 drift)
      },
      {
        itemNumber: '02',
        description: 'Rough-In',
        scheduledValue: '$50,000.00',
        previousApplications: '$10,000.00',
        thisPeriodWork: '$13,333.35',
        storedMaterials: '$0.00',
        reportedRetainage: '$2,333.33' // Exact is $2,333.34 (-$0.01 drift)
      }
    ],
    totalCompletedAndStored: '$56,666.70',
    totalRetainage: '$5,666.66', // Exact sum is $5,666.68 (-$0.02 drift)
    totalEarnedLessRetainage: '$51,000.04',
    lessPreviousCertificates: '$18,000.00',
    currentPaymentDue: '$33,000.04',
    balanceToFinish: '$48,999.96'
  });
  assert.equal(res.valid, false);
  const sovDrifts = res.errors.filter((e) => e.code === 'G703_RETAINAGE_DRIFT');
  assert.equal(sovDrifts.length, 2);
  const line5Err = res.errors.find((e) => e.code === 'G702_LINE5_RETAINAGE_MISMATCH');
  assert.ok(line5Err);
  assert.equal(line5Err.diffCents, -2);
});

test('24. Supports negative deductive change orders (Line 2 < 0) and balances cleanly', () => {
  const res = validateG702({
    originalContractSum: '$100,000.00',
    netChangeOrders: '-$12,500.00',
    contractSumToDate: '$87,500.00',
    totalCompletedAndStored: '$40,000.00',
    retainageRate: 10,
    totalRetainage: '$4,000.00',
    totalEarnedLessRetainage: '$36,000.00',
    lessPreviousCertificates: '$18,000.00',
    currentPaymentDue: '$18,000.00',
    balanceToFinish: '$51,500.00'
  });
  assert.equal(res.valid, true);
  assert.equal(res.expected.line2NetChangeOrdersCents, -1250000);
  assert.equal(res.expected.line3ContractSumToDateCents, 8750000);
});

test('25. Intercepts G702 summary overbilling (Line 4 > Line 3)', () => {
  const res = validateG702(
    makeBalancedG702({
      totalCompletedAndStored: '$115,000.00',
      totalRetainage: '$11,500.00',
      totalEarnedLessRetainage: '$103,500.00',
      currentPaymentDue: '$83,500.00',
      balanceToFinish: '$6,500.00'
    })
  );
  assert.equal(res.valid, false);
  const overErr = res.errors.find((e) => e.code === 'G702_OVERBILLING');
  assert.ok(overErr);
  assert.equal(overErr.overbilledCents, 500000);
});

test('26. Intercepts G703 line-item overbilling even when contract total is not exceeded', () => {
  const res = validateG702({
    originalContractSum: '$100,000.00',
    netChangeOrders: '$0.00',
    contractSumToDate: '$100,000.00',
    retainageRate: 10,
    sovLines: [
      {
        itemNumber: '01',
        description: 'Concrete',
        scheduledValue: '$40,000.00',
        previousApplications: '$30,000.00',
        thisPeriodWork: '$15,000.00', // $45,000 > $40,000 scheduled!
        storedMaterials: '$0.00'
      },
      {
        itemNumber: '02',
        description: 'Steel',
        scheduledValue: '$60,000.00',
        previousApplications: '$10,000.00',
        thisPeriodWork: '$5,000.00',
        storedMaterials: '$0.00'
      }
    ],
    totalCompletedAndStored: '$60,000.00',
    totalRetainage: '$6,000.00',
    totalEarnedLessRetainage: '$54,000.00',
    lessPreviousCertificates: '$36,000.00',
    currentPaymentDue: '$18,000.00',
    balanceToFinish: '$46,000.00'
  });
  assert.equal(res.valid, false);
  const lineOver = res.errors.find((e) => e.code === 'G703_LINE_OVERBILLING');
  assert.ok(lineOver);
  assert.equal(lineOver.overbilledCents, 500000);
});

test('27. Catches Line 3, Line 6, Line 8, and Line 9 arithmetic mismatches with exact diffs', () => {
  const res = validateG702(
    makeBalancedG702({
      contractSumToDate: '$110,000.05', // +$0.05
      totalEarnedLessRetainage: '$44,999.99', // -$0.01
      currentPaymentDue: '$25,000.10', // +$0.10
      balanceToFinish: '$64,999.90' // -$0.10
    })
  );
  assert.equal(res.valid, false);
  const codes = res.errors.map((e) => e.code);
  assert.ok(codes.includes('G702_LINE3_MISMATCH'));
  assert.ok(codes.includes('G702_LINE6_MISMATCH'));
  assert.ok(codes.includes('G702_LINE8_MISMATCH'));
  assert.ok(codes.includes('G702_LINE9_MISMATCH'));
  assert.equal(res.diffs.line3DiffCents, 5);
  assert.equal(res.diffs.line6DiffCents, -1);
  assert.equal(res.diffs.line8DiffCents, 10);
  assert.equal(res.diffs.line9DiffCents, -10);
});

test('28. Catches G703 SOV sum mismatches against Line 3 and Line 4', () => {
  const res = validateG702({
    originalContractSum: '$100,000.00',
    netChangeOrders: '$0.00',
    contractSumToDate: '$100,000.00',
    retainageRate: 10,
    sovLines: [
      {
        itemNumber: '01',
        scheduledValue: '$90,000.00', // $10,000 short of Line 3
        previousApplications: '$20,000.00',
        thisPeriodWork: '$10,000.00',
        storedMaterials: '$0.00'
      }
    ],
    totalCompletedAndStored: '$35,000.00', // $5,000 above SOV sum ($30,000)
    totalRetainage: '$3,000.00',
    totalEarnedLessRetainage: '$27,000.00',
    lessPreviousCertificates: '$18,000.00',
    currentPaymentDue: '$9,000.00',
    balanceToFinish: '$73,000.00'
  });
  assert.equal(res.valid, false);
  const codes = res.errors.map((e) => e.code);
  assert.ok(codes.includes('G702_SOV_CONTRACT_MISMATCH'));
  assert.ok(codes.includes('G702_LINE4_SOV_MISMATCH'));
});

test('29. Flags negative Line 7 and negative Line 8 Current Payment Due', () => {
  const negL7 = validateG702(makeBalancedG702({ lessPreviousCertificates: '-$1,000.00' }));
  assert.equal(negL7.valid, false);
  assert.ok(negL7.errors.some((e) => e.code === 'G702_LINE7_NEGATIVE'));

  const negL8 = validateG702(
    makeBalancedG702({
      lessPreviousCertificates: '$50,000.00',
      currentPaymentDue: '-$5,000.00'
    })
  );
  assert.equal(negL8.valid, false);
  assert.ok(negL8.errors.some((e) => e.code === 'G702_LINE8_NEGATIVE'));
});

test('30. Rejects invalid non-object input and missing Line 1 cleanly', () => {
  assert.equal(validateG702(null).valid, false);
  assert.equal(validateG702([]).valid, false);
  const noL1 = validateG702({ totalCompletedAndStored: '$10,000.00' });
  assert.equal(noL1.valid, false);
  assert.ok(noL1.errors.some((e) => e.code === 'G702_INVALID_LINE1'));
});
