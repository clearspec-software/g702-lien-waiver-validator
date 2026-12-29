/**
 * AIA G702 / G703 Integer-Cent ($0.01) Retainage & Progress Billing Validator
 *
 * Eliminates IEEE-754 floating-point drift (such as Excel $0.01/$0.02 rounding errors)
 * by performing all contract, Schedule of Values (SOV), and retainage arithmetic
 * in exact integer cents and integer basis points (1000 bps = 10.00%).
 *
 * Independent construction accounting software by ClearSpec Software;
 * not affiliated with or endorsed by The American Institute of Architects (AIA).
 */

const MAX_WHOLE_DOLLAR_DIGITS = 12; // Up to $999,999,999,999.99 (safe integer cents)

/**
 * Deterministically parses a USD amount (number or formatted currency string such as
 * "$185,400.00", "($14,250.00)", "$14,250.00-", "-600.25", "$ -") into exact integer cents.
 * Returns `null` if the input is empty, non-numeric, non-finite, or out of safe bounds.
 *
 * @param {number|string} input
 * @returns {number|null}
 */
export function parseToCents(input) {
  if (input === null || input === undefined) return null;

  if (typeof input === 'number') {
    if (!Number.isFinite(input) || Math.abs(input) > 999_999_999_999.99) return null;
    // Convert via fixed-precision decimal string to prevent binary float edge drift
    // e.g. 19.99 * 100 === 1998.9999999999998 -> Math.round gives 1999
    const rounded = Math.round((input + Number.EPSILON * Math.sign(input)) * 100);
    return rounded === 0 ? 0 : rounded;
  }

  if (typeof input !== 'string') return null;
  if (input.length > 128) return null;

  let raw = input.trim();
  if (!raw) return null;

  // Normalize Unicode minus (U+2212) and en-dash (U+2013) to ASCII hyphen-minus
  raw = raw.replace(/[\u2212\u2013]/g, '-');

  // Strip currency symbol and whitespace
  const cleaned = raw.replace(/[$\s\u00a0\u202f]/g, '');
  if (!cleaned) return null;

  // Excel accounting zero-dash formats ("$ -", "$-", "--")
  if (cleaned === '-' || cleaned === '--') {
    return 0;
  }

  let body = cleaned;
  let negative = false;

  for (let guard = 0; guard < 3; guard++) {
    if (body.startsWith('(') && body.endsWith(')')) {
      negative = !negative;
      body = body.slice(1, -1);
    } else if (body.startsWith('-')) {
      negative = !negative;
      body = body.slice(1);
    } else if (body.startsWith('+')) {
      body = body.slice(1);
    } else if (body.endsWith('-')) {
      negative = !negative;
      body = body.slice(0, -1);
    } else if (body.endsWith('+')) {
      body = body.slice(0, -1);
    } else {
      break;
    }
  }

  if (!body || body === '.') return null;

  // Strip US thousands commas after checking they are not malformed
  if (body.includes(',')) {
    if (!/^\d{1,3}(?:,\d{3})*(?:\.\d*)?$/.test(body)) {
      return null;
    }
    body = body.replace(/,/g, '');
  }

  if (!/^\d+(?:\.\d*)?$|^\.\d+$/.test(body)) {
    return null;
  }

  const [rawWhole = '0', fracPart = ''] = body.split('.');
  const trimmedWhole = rawWhole.replace(/^0+(?=\d)/, '') || '0';
  if (trimmedWhole.length > MAX_WHOLE_DOLLAR_DIGITS) {
    return null;
  }

  const wholeCents = Number.parseInt(trimmedWhole, 10) * 100;
  const paddedFrac = (fracPart + '000').slice(0, 3);
  const twoDigits = Number.parseInt(paddedFrac.slice(0, 2), 10) || 0;
  const thirdDigit = Number.parseInt(paddedFrac.slice(2, 3), 10) || 0;
  const roundedFrac = twoDigits + (thirdDigit >= 5 ? 1 : 0);

  const total = wholeCents + roundedFrac;
  if (total === 0) return 0;
  return negative ? -total : total;
}

/**
 * Formats exact integer cents as a USD currency string ("$185,400.00" or "-$600.00", never "-$0.00").
 *
 * @param {number} cents
 * @returns {string}
 */
export function formatCents(cents) {
  const num = Number(cents);
  const safe = Number.isFinite(num) ? Math.trunc(num) || 0 : 0;
  const neg = safe < 0;
  const abs = Math.abs(safe);
  const dollars = Math.floor(abs / 100)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const rem = String(abs % 100).padStart(2, '0');
  return `${neg ? '-$' : '$'}${dollars}.${rem}`;
}

/**
 * Parses a percentage value (e.g. 10, "10%", 5.5, "7.5%") into integer basis points (1000 bps = 10.00%).
 * Returns `null` if invalid or out of [0, 100]%.
 *
 * @param {number|string} rate
 * @returns {number|null}
 */
export function parseRateToBps(rate) {
  if (rate === null || rate === undefined) return null;
  let num;
  if (typeof rate === 'number') {
    num = rate;
  } else if (typeof rate === 'string') {
    const cleaned = rate.replace(/%/g, '').trim();
    if (!cleaned || !/^[+-]?\d*(?:\.\d+)?$/.test(cleaned)) return null;
    num = Number.parseFloat(cleaned);
  } else {
    return null;
  }
  if (!Number.isFinite(num) || num < 0 || num > 100) return null;
  return Math.round(num * 100);
}

/**
 * Computes exact half-up integer-cent retainage from integer cents and basis points (1000 bps = 10.00%).
 *
 * @param {number} amountCents
 * @param {number} rateBps
 * @returns {number}
 */
export function computeRetainageCents(amountCents, rateBps) {
  const amt = Math.trunc(Number(amountCents) || 0);
  const bps = Math.max(0, Math.trunc(Number(rateBps) || 0));
  if (amt === 0 || bps === 0) return 0;
  const sign = amt < 0 ? -1 : 1;
  const absProd = Math.abs(amt) * bps;
  const result = sign * Math.floor((absProd + 5000) / 10000);
  return result === 0 ? 0 : result;
}

function readCentsField(obj, centsKey, dollarKey) {
  if (obj[centsKey] !== undefined && obj[centsKey] !== null) {
    const val = obj[centsKey];
    if (typeof val === 'number' && Number.isSafeInteger(val)) {
      return { provided: true, valid: true, cents: val === 0 ? 0 : val };
    }
    return { provided: true, valid: false, cents: null };
  }
  if (obj[dollarKey] !== undefined && obj[dollarKey] !== null && obj[dollarKey] !== '') {
    const parsed = parseToCents(obj[dollarKey]);
    if (parsed !== null) {
      return { provided: true, valid: true, cents: parsed };
    }
    return { provided: true, valid: false, cents: null };
  }
  return { provided: false, valid: true, cents: null };
}

function addFinding(list, code, field, message, details = {}) {
  list.push({ code, field, message, ...details });
}

/**
 * Validates an AIA G702 Application for Payment (and optional G703 Schedule of Values lines)
 * using 100% integer-cent arithmetic to detect rounding drift, overbilling, and balancing errors.
 *
 * Supported G702 fields (pass either `*Cents` integer or dollar number/string):
 * - Line 1: `originalContractSumCents` / `originalContractSum`
 * - Line 2: `netChangeOrdersCents` / `netChangeOrders` (defaults to 0; may be negative for deductive COs)
 * - Line 3: `contractSumToDateCents` / `contractSumToDate` (expected: Line 1 + Line 2)
 * - Line 4: `totalCompletedAndStoredCents` / `totalCompletedAndStored`
 * - Line 5: `totalRetainageCents` / `totalRetainage` (plus optional `workCompleted` / `storedMaterials`
 *           and `retainageRate` / `workRetainageRate` / `storedRetainageRate` in percent, e.g. 10)
 * - Line 6: `totalEarnedLessRetainageCents` / `totalEarnedLessRetainage` (expected: Line 4 - Line 5)
 * - Line 7: `lessPreviousCertificatesCents` / `lessPreviousCertificates` (defaults to 0)
 * - Line 8: `currentPaymentDueCents` / `currentPaymentDue` (expected: Line 6 - Line 7)
 * - Line 9: `balanceToFinishCents` / `balanceToFinish` (expected: Line 3 - Line 6)
 * - Optional `sovLines`: array of G703 line items
 *
 * @param {object} input
 * @returns {object}
 */
export function validateG702(input) {
  const errors = [];
  const warnings = [];

  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    addFinding(errors, 'G702_INVALID_INPUT', 'input', 'G702 payload must be a JSON object.');
    return { valid: false, errors, warnings, summary: null, expected: null, diffs: null, sov: null };
  }

  // Parse core G702 lines
  const l1 = readCentsField(input, 'originalContractSumCents', 'originalContractSum');
  const l2 = readCentsField(input, 'netChangeOrdersCents', 'netChangeOrders');
  const l3 = readCentsField(input, 'contractSumToDateCents', 'contractSumToDate');
  const l4 = readCentsField(input, 'totalCompletedAndStoredCents', 'totalCompletedAndStored');
  const l5 = readCentsField(input, 'totalRetainageCents', 'totalRetainage');
  const l6 = readCentsField(input, 'totalEarnedLessRetainageCents', 'totalEarnedLessRetainage');
  const l7 = readCentsField(input, 'lessPreviousCertificatesCents', 'lessPreviousCertificates');
  const l8 = readCentsField(input, 'currentPaymentDueCents', 'currentPaymentDue');
  const l9 = readCentsField(input, 'balanceToFinishCents', 'balanceToFinish');

  const workCompleted = readCentsField(input, 'workCompletedCents', 'workCompleted');
  const storedMaterials = readCentsField(input, 'storedMaterialsCents', 'storedMaterials');

  // Check required / malformed numeric fields
  if (!l1.provided || !l1.valid) {
    addFinding(
      errors,
      'G702_INVALID_LINE1',
      'originalContractSum',
      'Line 1 (Original Contract Sum) is required and must be a valid currency amount or integer cents.'
    );
  } else if (l1.cents < 0) {
    addFinding(
      errors,
      'G702_NEGATIVE_LINE1',
      'originalContractSum',
      `Line 1 (Original Contract Sum) cannot be negative (${formatCents(l1.cents)}).`
    );
  }

  if (l2.provided && !l2.valid) {
    addFinding(
      errors,
      'G702_INVALID_LINE2',
      'netChangeOrders',
      'Line 2 (Net Change by Change Orders) must be a valid currency amount or integer cents.'
    );
  }

  if (l3.provided && !l3.valid) {
    addFinding(
      errors,
      'G702_INVALID_LINE3',
      'contractSumToDate',
      'Line 3 (Contract Sum to Date) must be a valid currency amount or integer cents.'
    );
  }

  if (l4.provided && !l4.valid) {
    addFinding(
      errors,
      'G702_INVALID_LINE4',
      'totalCompletedAndStored',
      'Line 4 (Total Completed & Stored to Date) must be a valid currency amount or integer cents.'
    );
  }

  if (l5.provided && !l5.valid) {
    addFinding(
      errors,
      'G702_INVALID_LINE5',
      'totalRetainage',
      'Line 5 (Total Retainage) must be a valid currency amount or integer cents.'
    );
  }

  if (l6.provided && !l6.valid) {
    addFinding(
      errors,
      'G702_INVALID_LINE6',
      'totalEarnedLessRetainage',
      'Line 6 (Total Earned Less Retainage) must be a valid currency amount or integer cents.'
    );
  }

  if (l7.provided && !l7.valid) {
    addFinding(
      errors,
      'G702_INVALID_LINE7',
      'lessPreviousCertificates',
      'Line 7 (Less Previous Certificates for Payment) must be a valid currency amount or integer cents.'
    );
  }

  if (l8.provided && !l8.valid) {
    addFinding(
      errors,
      'G702_INVALID_LINE8',
      'currentPaymentDue',
      'Line 8 (Current Payment Due) must be a valid currency amount or integer cents.'
    );
  }

  if (l9.provided && !l9.valid) {
    addFinding(
      errors,
      'G702_INVALID_LINE9',
      'balanceToFinish',
      'Line 9 (Balance to Finish, Including Retainage) must be a valid currency amount or integer cents.'
    );
  }

  // Validate optional retainage rates
  let defaultRetainageBps = null;
  if (input.retainageRate !== undefined && input.retainageRate !== null && input.retainageRate !== '') {
    defaultRetainageBps = parseRateToBps(input.retainageRate);
    if (defaultRetainageBps === null) {
      addFinding(
        errors,
        'G702_INVALID_RETAINAGE_RATE',
        'retainageRate',
        'retainageRate must be a valid percentage between 0 and 100.'
      );
    } else if (defaultRetainageBps > 2000) {
      warnings.push({
        code: 'G702_HIGH_RETAINAGE_RATE',
        field: 'retainageRate',
        message: `Retainage rate ${(defaultRetainageBps / 100).toFixed(2)}% exceeds typical 0%-20% commercial bounds.`
      });
    }
  }

  let workRetainageBps = null;
  if (input.workRetainageRate !== undefined && input.workRetainageRate !== null && input.workRetainageRate !== '') {
    workRetainageBps = parseRateToBps(input.workRetainageRate);
    if (workRetainageBps === null) {
      addFinding(
        errors,
        'G702_INVALID_WORK_RETAINAGE_RATE',
        'workRetainageRate',
        'workRetainageRate must be a valid percentage between 0 and 100.'
      );
    }
  }

  let storedRetainageBps = null;
  if (input.storedRetainageRate !== undefined && input.storedRetainageRate !== null && input.storedRetainageRate !== '') {
    storedRetainageBps = parseRateToBps(input.storedRetainageRate);
    if (storedRetainageBps === null) {
      addFinding(
        errors,
        'G702_INVALID_STORED_RETAINAGE_RATE',
        'storedRetainageRate',
        'storedRetainageRate must be a valid percentage between 0 and 100.'
      );
    }
  }

  // Evaluate G703 Schedule of Values lines if provided
  let sovResult = null;
  if (Array.isArray(input.sovLines)) {
    if (input.sovLines.length === 0) {
      addFinding(errors, 'G703_EMPTY_SOV', 'sovLines', 'G703 Schedule of Values cannot be an empty array.');
    } else {
      let sovScheduledSum = 0;
      let sovPrevSum = 0;
      let sovPeriodSum = 0;
      let sovStoredSum = 0;
      let sovCompletedAndStoredSum = 0;
      let sovRetainageSum = 0;
      let sovHasRetainageRates = false;
      const evaluatedLines = [];

      input.sovLines.forEach((rawLine, idx) => {
        const lineId = rawLine?.itemNumber ? String(rawLine.itemNumber) : `#${idx + 1}`;
        const sched = readCentsField(rawLine || {}, 'scheduledValueCents', 'scheduledValue');
        const prev = readCentsField(rawLine || {}, 'previousApplicationsCents', 'previousApplications');
        const period = readCentsField(rawLine || {}, 'thisPeriodWorkCents', 'thisPeriodWork');
        const stored = readCentsField(rawLine || {}, 'storedMaterialsCents', 'storedMaterials');
        const reportedRet = readCentsField(rawLine || {}, 'reportedRetainageCents', 'reportedRetainage');

        if (!sched.provided || !sched.valid) {
          addFinding(
            errors,
            'G703_INVALID_SCHEDULED_VALUE',
            `sovLines[${idx}].scheduledValue`,
            `SOV Item ${lineId} is missing or has an invalid Scheduled Value.`
          );
          return;
        }
        if ((prev.provided && !prev.valid) || (period.provided && !period.valid) || (stored.provided && !stored.valid)) {
          addFinding(
            errors,
            'G703_INVALID_LINE_AMOUNT',
            `sovLines[${idx}]`,
            `SOV Item ${lineId} contains an invalid numeric billing amount.`
          );
          return;
        }

        const schedCents = sched.cents;
        const prevCents = prev.provided ? prev.cents : 0;
        const periodCents = period.provided ? period.cents : 0;
        const storedCents = stored.provided ? stored.cents : 0;
        const workCents = prevCents + periodCents;
        const totalCompCents = workCents + storedCents;
        const balanceCents = schedCents - totalCompCents;

        // Guard negative billing on positive lines
        if (schedCents >= 0 && (prevCents < 0 || periodCents < 0 || storedCents < 0)) {
          addFinding(
            errors,
            'G703_NEGATIVE_BILLING',
            `sovLines[${idx}]`,
            `SOV Item ${lineId} has negative billing or stored material amounts on a positive Scheduled Value line.`
          );
        }

        // Guard overbilling
        if (schedCents >= 0 && totalCompCents > schedCents) {
          const overCents = totalCompCents - schedCents;
          addFinding(
            errors,
            'G703_LINE_OVERBILLING',
            `sovLines[${idx}]`,
            `SOV Item ${lineId} over-billed by ${formatCents(overCents)}: Completed + Stored (${formatCents(totalCompCents)}) exceeds Scheduled Value (${formatCents(schedCents)}).`,
            { overbilledCents: overCents }
          );
        } else if (schedCents < 0 && totalCompCents < schedCents) {
          const overCreditCents = schedCents - totalCompCents;
          addFinding(
            errors,
            'G703_DEDUCTIVE_OVERCREDIT',
            `sovLines[${idx}]`,
            `Deductive SOV Item ${lineId} exceeds its credit Scheduled Value (${formatCents(schedCents)}) by ${formatCents(overCreditCents)}.`,
            { overCreditCents }
          );
        }

        // Per-line retainage
        const lineWorkRateRaw = rawLine.retainageRate ?? rawLine.workRetainageRate ?? input.workRetainageRate ?? input.retainageRate;
        const lineStoredRateRaw = rawLine.storedRetainageRate ?? input.storedRetainageRate ?? lineWorkRateRaw;
        let lineRetCents = 0;

        if (lineWorkRateRaw !== undefined && lineWorkRateRaw !== null && lineWorkRateRaw !== '') {
          const wBps = parseRateToBps(lineWorkRateRaw);
          const sBps = parseRateToBps(lineStoredRateRaw);
          if (wBps === null || sBps === null) {
            addFinding(
              errors,
              'G703_INVALID_RETAINAGE_RATE',
              `sovLines[${idx}].retainageRate`,
              `SOV Item ${lineId} has an invalid retainage rate.`
            );
          } else {
            sovHasRetainageRates = true;
            lineRetCents = computeRetainageCents(workCents, wBps) + computeRetainageCents(storedCents, sBps);
          }
        }

        if (reportedRet.provided && !reportedRet.valid) {
          addFinding(
            errors,
            'G703_INVALID_REPORTED_RETAINAGE',
            `sovLines[${idx}].reportedRetainage`,
            `SOV Item ${lineId} has an invalid reportedRetainage value.`
          );
        } else if (reportedRet.provided && sovHasRetainageRates) {
          const driftCents = reportedRet.cents - lineRetCents;
          if (driftCents !== 0) {
            addFinding(
              errors,
              'G703_RETAINAGE_DRIFT',
              `sovLines[${idx}].reportedRetainage`,
              `SOV Item ${lineId} reported retainage (${formatCents(reportedRet.cents)}) drifts by ${formatCents(driftCents)} from exact integer-cent retainage (${formatCents(lineRetCents)}).`,
              { expectedCents: lineRetCents, reportedCents: reportedRet.cents, diffCents: driftCents }
            );
          }
        }

        sovScheduledSum += schedCents;
        sovPrevSum += prevCents;
        sovPeriodSum += periodCents;
        sovStoredSum += storedCents;
        sovCompletedAndStoredSum += totalCompCents;
        sovRetainageSum += lineRetCents;

        evaluatedLines.push({
          itemNumber: lineId,
          scheduledValueCents: schedCents,
          previousApplicationsCents: prevCents,
          thisPeriodWorkCents: periodCents,
          storedMaterialsCents: storedCents,
          totalCompletedAndStoredCents: totalCompCents,
          balanceToFinishCents: balanceCents,
          retainageCents: lineRetCents
        });
      });

      sovResult = {
        lineCount: evaluatedLines.length,
        scheduledValueSumCents: sovScheduledSum,
        previousApplicationsSumCents: sovPrevSum,
        thisPeriodWorkSumCents: sovPeriodSum,
        storedMaterialsSumCents: sovStoredSum,
        totalCompletedAndStoredSumCents: sovCompletedAndStoredSum,
        retainageSumCents: sovHasRetainageRates ? sovRetainageSum : null,
        lines: evaluatedLines
      };
    }
  }

  // If Line 1 is missing/invalid, return early since downstream equations depend on it
  if (!l1.provided || !l1.valid) {
    return { valid: false, errors, warnings, summary: null, expected: null, diffs: null, sov: sovResult };
  }

  const line1Cents = l1.cents;
  const line2Cents = l2.provided && l2.valid ? l2.cents : 0;
  const expectedLine3Cents = line1Cents + line2Cents;
  const line3Cents = l3.provided && l3.valid ? l3.cents : expectedLine3Cents;
  const diffLine3Cents = line3Cents - expectedLine3Cents;

  if (l3.provided && l3.valid && diffLine3Cents !== 0) {
    addFinding(
      errors,
      'G702_LINE3_MISMATCH',
      'contractSumToDate',
      `Line 3 Contract Sum to Date (${formatCents(line3Cents)}) does not equal Line 1 + Line 2 (${formatCents(expectedLine3Cents)}); difference: ${formatCents(diffLine3Cents)}.`,
      { expectedCents: expectedLine3Cents, reportedCents: line3Cents, diffCents: diffLine3Cents }
    );
  }

  if (expectedLine3Cents < 0) {
    addFinding(
      errors,
      'G702_NEGATIVE_LINE3',
      'contractSumToDate',
      `Line 3 Contract Sum to Date is negative (${formatCents(expectedLine3Cents)}) after deductive change orders.`
    );
  }

  // Cross-check Line 3 against G703 SOV Scheduled Value sum
  if (sovResult && sovResult.scheduledValueSumCents !== expectedLine3Cents) {
    const sovDiff = sovResult.scheduledValueSumCents - expectedLine3Cents;
    addFinding(
      errors,
      'G702_SOV_CONTRACT_MISMATCH',
      'sovLines',
      `G703 SOV Scheduled Value total (${formatCents(sovResult.scheduledValueSumCents)}) does not match Line 3 Contract Sum to Date (${formatCents(expectedLine3Cents)}); difference: ${formatCents(sovDiff)}.`,
      { expectedCents: expectedLine3Cents, reportedCents: sovResult.scheduledValueSumCents, diffCents: sovDiff }
    );
  }

  // Line 4: Total Completed & Stored to Date
  const expectedLine4Cents = sovResult
    ? sovResult.totalCompletedAndStoredSumCents
    : workCompleted.provided && workCompleted.valid && storedMaterials.provided && storedMaterials.valid
      ? workCompleted.cents + storedMaterials.cents
      : l4.provided && l4.valid
        ? l4.cents
        : 0;

  if (!l4.provided && !sovResult && !(workCompleted.provided && storedMaterials.provided)) {
    addFinding(
      errors,
      'G702_MISSING_LINE4',
      'totalCompletedAndStored',
      'Line 4 (Total Completed & Stored to Date) is required when sovLines are not provided.'
    );
  }

  const line4Cents = l4.provided && l4.valid ? l4.cents : expectedLine4Cents;
  const diffLine4Cents = line4Cents - expectedLine4Cents;

  if (l4.provided && l4.valid && sovResult && diffLine4Cents !== 0) {
    addFinding(
      errors,
      'G702_LINE4_SOV_MISMATCH',
      'totalCompletedAndStored',
      `Line 4 Total Completed & Stored (${formatCents(line4Cents)}) does not equal G703 SOV sum (${formatCents(expectedLine4Cents)}); difference: ${formatCents(diffLine4Cents)}.`,
      { expectedCents: expectedLine4Cents, reportedCents: line4Cents, diffCents: diffLine4Cents }
    );
  } else if (
    l4.provided &&
    l4.valid &&
    !sovResult &&
    workCompleted.provided &&
    workCompleted.valid &&
    storedMaterials.provided &&
    storedMaterials.valid &&
    diffLine4Cents !== 0
  ) {
    addFinding(
      errors,
      'G702_LINE4_COMPONENT_MISMATCH',
      'totalCompletedAndStored',
      `Line 4 (${formatCents(line4Cents)}) does not equal workCompleted + storedMaterials (${formatCents(expectedLine4Cents)}); difference: ${formatCents(diffLine4Cents)}.`,
      { expectedCents: expectedLine4Cents, reportedCents: line4Cents, diffCents: diffLine4Cents }
    );
  }

  // Overbilling check at G702 summary level
  if (expectedLine3Cents >= 0 && line4Cents > expectedLine3Cents) {
    const overCents = line4Cents - expectedLine3Cents;
    addFinding(
      errors,
      'G702_OVERBILLING',
      'totalCompletedAndStored',
      `Line 4 Total Completed & Stored (${formatCents(line4Cents)}) exceeds Line 3 Contract Sum to Date (${formatCents(expectedLine3Cents)}) by ${formatCents(overCents)}.`,
      { overbilledCents: overCents }
    );
  }

  // Line 5: Retainage calculation & Excel floating-point drift detection
  let expectedLine5Cents = null;
  if (sovResult && sovResult.retainageSumCents !== null) {
    expectedLine5Cents = sovResult.retainageSumCents;
  } else if (
    workCompleted.provided &&
    workCompleted.valid &&
    storedMaterials.provided &&
    storedMaterials.valid &&
    (workRetainageBps !== null || defaultRetainageBps !== null)
  ) {
    const wBps = workRetainageBps !== null ? workRetainageBps : defaultRetainageBps;
    const sBps = storedRetainageBps !== null ? storedRetainageBps : wBps;
    expectedLine5Cents =
      computeRetainageCents(workCompleted.cents, wBps) +
      computeRetainageCents(storedMaterials.cents, sBps);
  } else if (defaultRetainageBps !== null) {
    expectedLine5Cents = computeRetainageCents(expectedLine4Cents, defaultRetainageBps);
  } else if (l5.provided && l5.valid) {
    expectedLine5Cents = l5.cents;
  } else {
    expectedLine5Cents = 0;
  }

  const line5Cents = l5.provided && l5.valid ? l5.cents : expectedLine5Cents;
  const diffLine5Cents = line5Cents - expectedLine5Cents;

  if (l5.provided && l5.valid && diffLine5Cents !== 0) {
    addFinding(
      errors,
      'G702_LINE5_RETAINAGE_MISMATCH',
      'totalRetainage',
      `Line 5 Total Retainage (${formatCents(line5Cents)}) drifts by ${formatCents(diffLine5Cents)} from exact integer-cent retainage (${formatCents(expectedLine5Cents)}).`,
      { expectedCents: expectedLine5Cents, reportedCents: line5Cents, diffCents: diffLine5Cents }
    );
  }

  if (line5Cents < 0) {
    addFinding(
      errors,
      'G702_NEGATIVE_LINE5',
      'totalRetainage',
      `Line 5 Total Retainage cannot be negative (${formatCents(line5Cents)}).`
    );
  }

  // Line 6: Total Earned Less Retainage = Line 4 - Line 5
  const expectedLine6Cents = expectedLine4Cents - expectedLine5Cents;
  const line6Cents = l6.provided && l6.valid ? l6.cents : expectedLine6Cents;
  const diffLine6Cents = line6Cents - expectedLine6Cents;

  if (l6.provided && l6.valid && diffLine6Cents !== 0) {
    addFinding(
      errors,
      'G702_LINE6_MISMATCH',
      'totalEarnedLessRetainage',
      `Line 6 Total Earned Less Retainage (${formatCents(line6Cents)}) does not equal Line 4 - Line 5 (${formatCents(expectedLine6Cents)}); difference: ${formatCents(diffLine6Cents)}.`,
      { expectedCents: expectedLine6Cents, reportedCents: line6Cents, diffCents: diffLine6Cents }
    );
  }

  // Line 7: Less Previous Certificates for Payment
  const line7Cents = l7.provided && l7.valid ? l7.cents : 0;
  if (line7Cents < 0) {
    addFinding(
      errors,
      'G702_LINE7_NEGATIVE',
      'lessPreviousCertificates',
      `Line 7 Less Previous Certificates (${formatCents(line7Cents)}) cannot be negative.`
    );
  }

  // Line 8: Current Payment Due = Line 6 - Line 7
  const expectedLine8Cents = expectedLine6Cents - line7Cents;
  const line8Cents = l8.provided && l8.valid ? l8.cents : expectedLine8Cents;
  const diffLine8Cents = line8Cents - expectedLine8Cents;

  if (l8.provided && l8.valid && diffLine8Cents !== 0) {
    addFinding(
      errors,
      'G702_LINE8_MISMATCH',
      'currentPaymentDue',
      `Line 8 Current Payment Due (${formatCents(line8Cents)}) does not equal Line 6 - Line 7 (${formatCents(expectedLine8Cents)}); difference: ${formatCents(diffLine8Cents)}.`,
      { expectedCents: expectedLine8Cents, reportedCents: line8Cents, diffCents: diffLine8Cents }
    );
  }

  if (expectedLine8Cents < 0) {
    addFinding(
      errors,
      'G702_LINE8_NEGATIVE',
      'currentPaymentDue',
      `Line 8 Current Payment Due is negative (${formatCents(expectedLine8Cents)}) because Line 7 exceeds Line 6.`
    );
  }

  // Line 9: Balance to Finish, Including Retainage = Line 3 - Line 6
  const expectedLine9Cents = expectedLine3Cents - expectedLine6Cents;
  const line9Cents = l9.provided && l9.valid ? l9.cents : expectedLine9Cents;
  const diffLine9Cents = line9Cents - expectedLine9Cents;

  if (l9.provided && l9.valid && diffLine9Cents !== 0) {
    addFinding(
      errors,
      'G702_LINE9_MISMATCH',
      'balanceToFinish',
      `Line 9 Balance to Finish (${formatCents(line9Cents)}) does not equal Line 3 - Line 6 (${formatCents(expectedLine9Cents)}); difference: ${formatCents(diffLine9Cents)}.`,
      { expectedCents: expectedLine9Cents, reportedCents: line9Cents, diffCents: diffLine9Cents }
    );
  }

  if (expectedLine9Cents < 0) {
    addFinding(
      errors,
      'G702_LINE9_NEGATIVE',
      'balanceToFinish',
      `Line 9 Balance to Finish Including Retainage is negative (${formatCents(expectedLine9Cents)}).`
    );
  }

  const expected = {
    line1OriginalContractSumCents: line1Cents,
    line2NetChangeOrdersCents: line2Cents,
    line3ContractSumToDateCents: expectedLine3Cents,
    line4TotalCompletedAndStoredCents: expectedLine4Cents,
    line5TotalRetainageCents: expectedLine5Cents,
    line6TotalEarnedLessRetainageCents: expectedLine6Cents,
    line7LessPreviousCertificatesCents: line7Cents,
    line8CurrentPaymentDueCents: expectedLine8Cents,
    line9BalanceToFinishCents: expectedLine9Cents
  };

  const summary = {
    line1OriginalContractSum: formatCents(expectedLine3Cents - line2Cents),
    line2NetChangeOrders: formatCents(line2Cents),
    line3ContractSumToDate: formatCents(expectedLine3Cents),
    line4TotalCompletedAndStored: formatCents(expectedLine4Cents),
    line5TotalRetainage: formatCents(expectedLine5Cents),
    line6TotalEarnedLessRetainage: formatCents(expectedLine6Cents),
    line7LessPreviousCertificates: formatCents(line7Cents),
    line8CurrentPaymentDue: formatCents(expectedLine8Cents),
    line9BalanceToFinish: formatCents(expectedLine9Cents)
  };

  const diffs = {
    line3DiffCents: diffLine3Cents,
    line4DiffCents: diffLine4Cents,
    line5DiffCents: diffLine5Cents,
    line6DiffCents: diffLine6Cents,
    line8DiffCents: diffLine8Cents,
    line9DiffCents: diffLine9Cents
  };

  return {
    valid: errors.length === 0,
    errors,
    warnings,
    summary,
    expected,
    diffs,
    sov: sovResult
  };
}
