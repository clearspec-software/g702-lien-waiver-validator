/**
 * 12-State US Statutory Construction Lien Waiver Compliance Validator
 *
 * Validates statutory state coverage, waiver classification (4 types), required
 * party/project fields, integer-cent payment amounts, calendar dates, through-date
 * vs. check-amount penny-sync rules, mandatory statutory notice text, and
 * state-specific execution requirements (WY notary, GA 90-day / MS 60-day witness,
 * MI claimant phone, UT parcel/SCR ID, MA perjury clause, TX HB 2237 post-2022).
 *
 * Independent software by ClearSpec Software; not legal advice.
 */

import {
  STATUTORY_STATE_CODES,
  WAIVER_TYPES,
  WAIVER_TYPE_LABELS,
  getStatutoryState
} from './states.mjs';
import { formatCents, parseToCents } from './g702-validator.mjs';

/**
 * Validates and normalizes calendar dates in `YYYY-MM-DD` or `MM/DD/YYYY` format.
 * Rejects impossible calendar dates such as `2026-02-30` or `2026-13-01`.
 *
 * @param {string} raw
 * @returns {{ valid: boolean, iso: string }}
 */
export function normalizeDate(raw) {
  if (typeof raw !== 'string') return { valid: false, iso: '' };
  const str = raw.trim();
  if (!str || str.length > 32) return { valid: false, iso: '' };

  let y;
  let m;
  let d;
  const isoMatch = str.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  const usMatch = str.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);

  if (isoMatch) {
    y = Number(isoMatch[1]);
    m = Number(isoMatch[2]);
    d = Number(isoMatch[3]);
  } else if (usMatch) {
    m = Number(usMatch[1]);
    d = Number(usMatch[2]);
    y = Number(usMatch[3]);
  } else {
    return { valid: false, iso: str };
  }

  if (y < 1990 || y > 2100 || m < 1 || m > 12 || d < 1 || d > 31) {
    return { valid: false, iso: str };
  }

  const probe = new Date(Date.UTC(y, m - 1, d));
  if (
    probe.getUTCFullYear() !== y ||
    probe.getUTCMonth() !== m - 1 ||
    probe.getUTCDate() !== d
  ) {
    return { valid: false, iso: str };
  }

  const iso = `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  return { valid: true, iso };
}

function addFinding(list, code, field, message, details = {}) {
  list.push({ code, field, message, ...details });
}

function resolveAmountCents(input, centsKey, dollarKey) {
  if (input[centsKey] !== undefined && input[centsKey] !== null) {
    const val = input[centsKey];
    if (typeof val === 'number' && Number.isSafeInteger(val)) {
      return { provided: true, valid: true, cents: val === 0 ? 0 : val };
    }
    return { provided: true, valid: false, cents: null };
  }
  if (input[dollarKey] !== undefined && input[dollarKey] !== null && input[dollarKey] !== '') {
    const parsed = parseToCents(input[dollarKey]);
    if (parsed !== null) {
      return { provided: true, valid: true, cents: parsed };
    }
    return { provided: true, valid: false, cents: null };
  }
  return { provided: false, valid: true, cents: null };
}

/**
 * Validates a US statutory construction lien waiver payload against 12-state statutory rules.
 *
 * @param {object} input
 * @returns {object}
 */
export function validateLienWaiver(input) {
  const errors = [];
  const warnings = [];

  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    addFinding(errors, 'WAIVER_INVALID_INPUT', 'input', 'Lien waiver payload must be a JSON object.');
    return {
      valid: false,
      state: null,
      stateName: null,
      statuteBase: null,
      citation: null,
      waiverType: null,
      waiverTypeLabel: null,
      errors,
      warnings,
      normalized: null
    };
  }

  // 1. Statutory State validation
  const rawState = typeof input.state === 'string' ? input.state.trim().toUpperCase() : '';
  const stateSpec = getStatutoryState(rawState);
  if (!stateSpec) {
    addFinding(
      errors,
      'WAIVER_UNSUPPORTED_STATE',
      'state',
      `State "${rawState || ''}" is not one of the 12 statutory lien waiver states (${STATUTORY_STATE_CODES.join(', ')}).`
    );
  }

  // 2. Waiver Type validation (4 classifications)
  const rawType = typeof input.waiverType === 'string' ? input.waiverType.trim().toLowerCase() : '';
  const typeValid = WAIVER_TYPES.includes(rawType);
  if (!typeValid) {
    addFinding(
      errors,
      'WAIVER_INVALID_TYPE',
      'waiverType',
      `Invalid waiverType "${rawType || ''}". Expected one of: ${WAIVER_TYPES.join(', ')}.`
    );
  }

  const isConditional = typeValid ? rawType.startsWith('conditional') : true;
  const isProgress = typeValid ? rawType.endsWith('progress') : true;

  // 3. Required Party & Job Identification fields
  const claimantName = String(input.claimantName ?? '').trim();
  const customerName = String(input.customerName ?? input.gcName ?? '').trim();
  const ownerName = String(input.ownerName ?? '').trim();
  const jobLocation = String(input.jobLocation ?? input.projectAddress ?? '').trim();
  const signerName = String(input.signerName ?? '').trim();
  const makerOfCheck = String(input.makerOfCheck ?? customerName).trim();
  const checkPayableTo = String(input.checkPayableTo ?? claimantName).trim();

  if (!claimantName) {
    addFinding(errors, 'WAIVER_MISSING_FIELD', 'claimantName', 'Claimant legal company name is required.');
  }
  if (!customerName) {
    addFinding(errors, 'WAIVER_MISSING_FIELD', 'customerName', 'Customer / General Contractor name is required.');
  }
  if (!ownerName) {
    addFinding(errors, 'WAIVER_MISSING_FIELD', 'ownerName', 'Property Owner name is required.');
  }
  if (!jobLocation) {
    addFinding(errors, 'WAIVER_MISSING_FIELD', 'jobLocation', 'Jobsite address / property location is required.');
  }
  if (!signerName) {
    addFinding(errors, 'WAIVER_MISSING_FIELD', 'signerName', 'Authorized signer name is required.');
  }

  // Conditional waivers require explicit check maker and payee
  if (isConditional && (!makerOfCheck || !checkPayableTo)) {
    addFinding(
      errors,
      'WAIVER_MISSING_CHECK_PARTIES',
      'makerOfCheck',
      'Conditional waivers require both Maker of Check (payer) and Check Payable To (payee).'
    );
  }

  // 4. Integer-cent Amount validation
  const amount = resolveAmountCents(input, 'amountCents', 'amount');
  if (!amount.provided || !amount.valid) {
    addFinding(
      errors,
      'WAIVER_INVALID_AMOUNT',
      'amount',
      'Waiver payment amount is required and must be a valid USD amount or integer cents.'
    );
  } else if (amount.cents < 0) {
    addFinding(
      errors,
      'WAIVER_NEGATIVE_AMOUNT',
      'amount',
      `Waiver payment amount cannot be negative (${formatCents(amount.cents)}).`
    );
  }

  // Optional Penny-Sync check against G702 Line 8 Current Payment Due
  const expectedDue = resolveAmountCents(input, 'expectedPaymentDueCents', 'expectedPaymentDue');
  if (expectedDue.provided && !expectedDue.valid) {
    addFinding(
      errors,
      'WAIVER_INVALID_EXPECTED_DUE',
      'expectedPaymentDue',
      'expectedPaymentDue must be a valid USD amount or integer cents.'
    );
  } else if (amount.provided && amount.valid && expectedDue.provided && expectedDue.valid) {
    const diffCents = amount.cents - expectedDue.cents;
    if (diffCents !== 0) {
      addFinding(
        errors,
        'WAIVER_PENNY_SYNC_MISMATCH',
        'amount',
        `Waiver amount (${formatCents(amount.cents)}) differs from G702 Line 8 Current Payment Due (${formatCents(expectedDue.cents)}) by ${formatCents(diffCents)}.`,
        { expectedCents: expectedDue.cents, reportedCents: amount.cents, diffCents }
      );
    }
  }

  // Optional Retainage Carve-Out validation for Progress Waivers
  const retainageEx = resolveAmountCents(input, 'retainageExceptionCents', 'retainageException');
  if (retainageEx.provided && !retainageEx.valid) {
    addFinding(
      errors,
      'WAIVER_INVALID_RETAINAGE_EXCEPTION',
      'retainageException',
      'retainageException must be a valid USD amount or integer cents.'
    );
  } else if (retainageEx.provided && retainageEx.valid && retainageEx.cents < 0) {
    addFinding(
      errors,
      'WAIVER_NEGATIVE_RETAINAGE_EXCEPTION',
      'retainageException',
      `Progress waiver retainage carve-out cannot be negative (${formatCents(retainageEx.cents)}).`
    );
  }

  // 5. Calendar Dates & Through-Date vs. Period-To rules
  let normalizedThroughDate = null;
  if (isProgress) {
    if (!input.throughDate || !String(input.throughDate).trim()) {
      addFinding(
        errors,
        'WAIVER_MISSING_THROUGH_DATE',
        'throughDate',
        'Progress lien waivers require a valid "Through Date" cutoff.'
      );
    } else {
      const parsedThrough = normalizeDate(String(input.throughDate));
      if (!parsedThrough.valid) {
        addFinding(
          errors,
          'WAIVER_INVALID_DATE',
          'throughDate',
          `Invalid Through Date "${input.throughDate}". Use YYYY-MM-DD or MM/DD/YYYY.`
        );
      } else {
        normalizedThroughDate = parsedThrough.iso;
      }
    }
  } else if (input.throughDate && String(input.throughDate).trim()) {
    const parsedThrough = normalizeDate(String(input.throughDate));
    if (!parsedThrough.valid) {
      addFinding(
        errors,
        'WAIVER_INVALID_DATE',
        'throughDate',
        `Invalid Through Date "${input.throughDate}". Use YYYY-MM-DD or MM/DD/YYYY.`
      );
    } else {
      normalizedThroughDate = parsedThrough.iso;
    }
  }

  if (input.periodTo && String(input.periodTo).trim()) {
    const parsedPeriodTo = normalizeDate(String(input.periodTo));
    if (!parsedPeriodTo.valid) {
      addFinding(
        errors,
        'WAIVER_INVALID_DATE',
        'periodTo',
        `Invalid Pay App Period To date "${input.periodTo}". Use YYYY-MM-DD or MM/DD/YYYY.`
      );
    } else if (isProgress && normalizedThroughDate && normalizedThroughDate !== parsedPeriodTo.iso) {
      addFinding(
        errors,
        'WAIVER_THROUGH_DATE_MISMATCH',
        'throughDate',
        `Progress waiver Through Date (${normalizedThroughDate}) does not match Pay App Period To (${parsedPeriodTo.iso}).`
      );
    }
  }

  let normalizedSignatureDate = null;
  if (input.signatureDate && String(input.signatureDate).trim()) {
    const parsedSig = normalizeDate(String(input.signatureDate));
    if (!parsedSig.valid) {
      addFinding(
        errors,
        'WAIVER_INVALID_DATE',
        'signatureDate',
        `Invalid signatureDate "${input.signatureDate}". Use YYYY-MM-DD or MM/DD/YYYY.`
      );
    } else {
      normalizedSignatureDate = parsedSig.iso;
    }
  }

  // 6. Premature Final Waiver Guard & Unconditional Cash-in-Bank Safety Gate
  const remainingBalance = resolveAmountCents(input, 'remainingBalanceCents', 'remainingBalance');
  if (!isProgress && remainingBalance.provided && remainingBalance.valid && remainingBalance.cents > 0) {
    addFinding(
      errors,
      'WAIVER_PREMATURE_FINAL',
      'waiverType',
      `Final waiver selected while contract balance / retainage of ${formatCents(remainingBalance.cents)} remains unpaid.`
    );
  }

  if (!isConditional) {
    if (input.fundsClearedConfirmed !== true) {
      addFinding(
        errors,
        'WAIVER_UNCONDITIONAL_UNCONFIRMED',
        'fundsClearedConfirmed',
        'Unconditional waivers are enforceable even if unpaid. Set fundsClearedConfirmed: true only after payment has cleared the bank, or switch to a conditional waiver.'
      );
    }
    if (amount.provided && amount.valid && amount.cents === 0 && input.allowZeroDollarUnconditional !== true) {
      warnings.push({
        code: 'WAIVER_ZERO_DOLLAR_UNCONDITIONAL',
        field: 'amount',
        message: 'Unconditional waiver has a $0.00 payment amount. Confirm no unpaid work exists through the cutoff date.'
      });
    }
  }

  // 7. Mandatory Statutory Notice & Wording Integrity Check
  if (input.statutoryWordingIntact === false) {
    addFinding(
      errors,
      'WAIVER_STATUTORY_WORDING_ALTERED',
      'statutoryWordingIntact',
      `Statutory lien waivers in ${stateSpec ? stateSpec.name : 'statutory states'} are unenforceable if mandatory statutory notice/release wording is altered.`
    );
  }

  if (stateSpec && typeValid && typeof input.noticeText === 'string') {
    const noticeUpper = input.noticeText.toUpperCase();
    const requiredKeywords = isConditional
      ? stateSpec.mandatoryNoticeKeywords.conditional
      : stateSpec.mandatoryNoticeKeywords.unconditional;
    const missingKeywords = requiredKeywords.filter((kw) => !noticeUpper.includes(kw));
    if (missingKeywords.length > 0) {
      addFinding(
        errors,
        'WAIVER_MISSING_STATUTORY_NOTICE',
        'noticeText',
        `${stateSpec.name} (${stateSpec.citations[rawType]}) mandatory statutory notice is missing required text: ${missingKeywords.join(', ')}.`,
        { missingKeywords }
      );
    }
  }

  // 8. State-Specific Statutory Execution Gates
  if (stateSpec) {
    if (stateSpec.requiresNotary && input.includeNotaryBlock !== true) {
      addFinding(
        errors,
        'WAIVER_WY_NOTARY_REQUIRED',
        'includeNotaryBlock',
        `${stateSpec.name} (${stateSpec.statuteBase}) mandates notarization for lien waivers to be valid. Set includeNotaryBlock: true.`
      );
    }

    if (stateSpec.requiresWitness && input.includeWitnessBlock !== true) {
      const code = stateSpec.code === 'GA' ? 'WAIVER_GA_WITNESS_REQUIRED' : 'WAIVER_MS_WITNESS_REQUIRED';
      addFinding(
        errors,
        code,
        'includeWitnessBlock',
        `${stateSpec.name} (${stateSpec.statuteBase}) requires witness attestation and enforces a ${stateSpec.affidavitWindowDays}-day Affidavit of Nonpayment window. Set includeWitnessBlock: true.`
      );
    }

    if (stateSpec.requiresClaimantPhone && !String(input.claimantPhone ?? '').trim()) {
      addFinding(
        errors,
        'WAIVER_MI_PHONE_REQUIRED',
        'claimantPhone',
        'Michigan (MCL § 570.1115) statutory waiver forms require Claimant Telephone Number.'
      );
    }

    if (stateSpec.requiresParcelOrScr && !String(input.parcelOrRegistryId ?? '').trim() && !jobLocation) {
      addFinding(
        errors,
        'WAIVER_UT_PARCEL_REQUIRED',
        'parcelOrRegistryId',
        'Utah (Utah Code Ann. § 38-1a-802) requires a Property Tax Parcel ID, State Construction Registry (SCR) number, or job location.'
      );
    }

    if (stateSpec.requiresPerjuryClause && input.perjuryClauseIncluded === false) {
      addFinding(
        errors,
        'WAIVER_MA_PERJURY_REQUIRED',
        'perjuryClauseIncluded',
        'Massachusetts (M.G.L. c. 254, § 32) waivers must be executed under the pains and penalties of perjury.'
      );
    }

    if (stateSpec.code === 'TX' && input.includeNotaryBlock === true) {
      warnings.push({
        code: 'WAIVER_TX_NOTARY_OPTIONAL',
        field: 'includeNotaryBlock',
        message: 'Under Texas HB 2237 (Tex. Prop. Code § 53.281(b)), notarization is no longer required for contracts entered on or after Jan 1, 2022 unless requested by lender.'
      });
    }

    if (stateSpec.affidavitWindowDays && input.affidavitDeadlineAcknowledged !== true) {
      warnings.push({
        code: 'WAIVER_AFFIDAVIT_WINDOW_WARNING',
        field: 'affidavitDeadlineAcknowledged',
        message: `${stateSpec.name} (${stateSpec.statuteBase}) conclusively deems payment received ${stateSpec.affidavitWindowDays} days after execution unless an Affidavit of Nonpayment is filed.`
      });
    }
  }

  return {
    valid: errors.length === 0,
    state: stateSpec ? stateSpec.code : null,
    stateName: stateSpec ? stateSpec.name : null,
    statuteBase: stateSpec ? stateSpec.statuteBase : null,
    citation: stateSpec && typeValid ? stateSpec.citations[rawType] : null,
    waiverType: typeValid ? rawType : null,
    waiverTypeLabel: typeValid ? WAIVER_TYPE_LABELS[rawType] : null,
    errors,
    warnings,
    normalized: {
      state: stateSpec ? stateSpec.code : null,
      waiverType: typeValid ? rawType : null,
      claimantName,
      customerName,
      ownerName,
      jobLocation,
      signerName,
      makerOfCheck,
      checkPayableTo,
      amountCents: amount.valid ? amount.cents : null,
      amountFormatted: amount.valid && amount.cents !== null ? formatCents(amount.cents) : null,
      throughDate: normalizedThroughDate,
      signatureDate: normalizedSignatureDate,
      requiredHeading: stateSpec && typeValid ? stateSpec.headings[rawType] : null,
      mandatoryNotice: stateSpec && typeValid
        ? (isConditional ? stateSpec.conditionalNotice : stateSpec.unconditionalNotice)
        : null
    }
  };
}
