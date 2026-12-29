/**
 * 12-State US Statutory Construction Lien Waiver Registry
 *
 * Covers the 12 US jurisdictions that prescribe statutory lien waiver forms:
 * CA, TX, FL, GA, AZ, MI, MO, MS, NV, UT, WY, MA
 * across all 4 standard waiver classifications:
 * - conditional_progress
 * - unconditional_progress
 * - conditional_final
 * - unconditional_final
 *
 * Public-domain statutory citations and compliance metadata.
 * Independent software by ClearSpec Software; not legal advice.
 */

export const WAIVER_TYPES = Object.freeze([
  'conditional_progress',
  'unconditional_progress',
  'conditional_final',
  'unconditional_final'
]);

export const WAIVER_TYPE_LABELS = Object.freeze({
  conditional_progress: 'Conditional Waiver and Release on Progress Payment',
  unconditional_progress: 'Unconditional Waiver and Release on Progress Payment',
  conditional_final: 'Conditional Waiver and Release on Final Payment',
  unconditional_final: 'Unconditional Waiver and Release on Final Payment'
});

export const STATUTORY_STATES = Object.freeze({
  CA: Object.freeze({
    code: 'CA',
    name: 'California',
    statuteBase: 'Cal. Civ. Code §§ 8132, 8134, 8136, 8138',
    citations: Object.freeze({
      conditional_progress: 'Cal. Civ. Code § 8132',
      unconditional_progress: 'Cal. Civ. Code § 8134',
      conditional_final: 'Cal. Civ. Code § 8136',
      unconditional_final: 'Cal. Civ. Code § 8138'
    }),
    headings: Object.freeze({
      conditional_progress: 'CONDITIONAL WAIVER AND RELEASE ON PROGRESS PAYMENT',
      unconditional_progress: 'UNCONDITIONAL WAIVER AND RELEASE ON PROGRESS PAYMENT',
      conditional_final: 'CONDITIONAL WAIVER AND RELEASE ON FINAL PAYMENT',
      unconditional_final: 'UNCONDITIONAL WAIVER AND RELEASE ON FINAL PAYMENT'
    }),
    requiresNotary: false,
    optionalNotaryOrDeclaration: false,
    requiresWitness: false,
    requiresClaimantPhone: false,
    requiresParcelOrScr: false,
    requiresPerjuryClause: false,
    affidavitWindowDays: null,
    mandatoryNoticeKeywords: Object.freeze({
      conditional: Object.freeze(['NOTICE', 'EFFECTIVE ON RECEIPT OF PAYMENT']),
      unconditional: Object.freeze(['NOTICE TO CLAIMANT', 'UNCONDITIONALLY', 'EVEN IF YOU HAVE NOT BEEN PAID'])
    }),
    conditionalNotice:
      "NOTICE: THIS DOCUMENT WAIVES THE CLAIMANT'S LIEN, STOP PAYMENT NOTICE, AND PAYMENT BOND RIGHTS EFFECTIVE ON RECEIPT OF PAYMENT. A PERSON SHOULD NOT RELY ON THIS DOCUMENT UNLESS SATISFIED THAT THE CLAIMANT HAS RECEIVED PAYMENT.",
    unconditionalNotice:
      'NOTICE TO CLAIMANT: THIS DOCUMENT WAIVES AND RELEASES LIEN, STOP PAYMENT NOTICE, AND PAYMENT BOND RIGHTS UNCONDITIONALLY AND STATES THAT YOU HAVE BEEN PAID FOR GIVING UP THOSE RIGHTS. THIS DOCUMENT IS ENFORCEABLE AGAINST YOU IF YOU SIGN IT, EVEN IF YOU HAVE NOT BEEN PAID. IF YOU HAVE NOT BEEN PAID, USE A CONDITIONAL WAIVER AND RELEASE FORM.'
  }),

  TX: Object.freeze({
    code: 'TX',
    name: 'Texas',
    statuteBase: 'Tex. Prop. Code § 53.284 (HB 2237 Post-2022 Rules)',
    citations: Object.freeze({
      conditional_progress: 'Tex. Prop. Code § 53.284(b)',
      unconditional_progress: 'Tex. Prop. Code § 53.284(c)',
      conditional_final: 'Tex. Prop. Code § 53.284(d)',
      unconditional_final: 'Tex. Prop. Code § 53.284(e)'
    }),
    headings: Object.freeze({
      conditional_progress: 'CONDITIONAL WAIVER AND RELEASE ON PROGRESS PAYMENT',
      unconditional_progress: 'UNCONDITIONAL WAIVER AND RELEASE ON PROGRESS PAYMENT',
      conditional_final: 'CONDITIONAL WAIVER AND RELEASE ON FINAL PAYMENT',
      unconditional_final: 'UNCONDITIONAL WAIVER AND RELEASE ON FINAL PAYMENT'
    }),
    requiresNotary: false,
    optionalNotaryOrDeclaration: true,
    requiresWitness: false,
    requiresClaimantPhone: false,
    requiresParcelOrScr: false,
    requiresPerjuryClause: false,
    affidavitWindowDays: null,
    mandatoryNoticeKeywords: Object.freeze({
      conditional: Object.freeze(['53.284', 'CONDITIONALLY']),
      unconditional: Object.freeze(['NOTICE', 'UNCONDITIONALLY', 'IF YOU HAVE NOT BEEN PAID'])
    }),
    conditionalNotice:
      "STATUTORY NOTICE (TEX. PROP. CODE § 53.284): THIS DOCUMENT WAIVES MECHANIC'S LIEN, STOP PAYMENT, AND BOND CLAIM RIGHTS CONDITIONALLY UPON ACTUAL RECEIPT AND BANK CLEARANCE OF THE PAYMENT SUM SET FORTH BELOW. UNDER TEX. PROP. CODE § 53.281(b), NOTARIZATION IS NOT REQUIRED FOR CONTRACTS ENTERED ON OR AFTER JANUARY 1, 2022 UNLESS REQUESTED BY LENDER/CONTRACT.",
    unconditionalNotice:
      'NOTICE: THIS DOCUMENT WAIVES RIGHTS UNCONDITIONALLY AND STATES THAT YOU HAVE BEEN PAID FOR GIVING UP THOSE RIGHTS. IT IS PROHIBITED FOR A PERSON TO REQUIRE YOU TO SIGN THIS DOCUMENT IF YOU HAVE NOT BEEN PAID THE PAYMENT AMOUNT SET FORTH BELOW. IF YOU HAVE NOT BEEN PAID, USE A CONDITIONAL RELEASE FORM.'
  }),

  FL: Object.freeze({
    code: 'FL',
    name: 'Florida',
    statuteBase: 'Fla. Stat. § 713.20(4), (5) & (7)',
    citations: Object.freeze({
      conditional_progress: 'Fla. Stat. § 713.20(4) & (7)',
      unconditional_progress: 'Fla. Stat. § 713.20(4)',
      conditional_final: 'Fla. Stat. § 713.20(5) & (7)',
      unconditional_final: 'Fla. Stat. § 713.20(5)'
    }),
    headings: Object.freeze({
      conditional_progress: 'CONDITIONAL WAIVER AND RELEASE OF LIEN UPON PROGRESS PAYMENT',
      unconditional_progress: 'WAIVER AND RELEASE OF LIEN UPON PROGRESS PAYMENT',
      conditional_final: 'CONDITIONAL WAIVER AND RELEASE OF LIEN UPON FINAL PAYMENT',
      unconditional_final: 'WAIVER AND RELEASE OF LIEN UPON FINAL PAYMENT'
    }),
    requiresNotary: false,
    optionalNotaryOrDeclaration: false,
    requiresWitness: false,
    requiresClaimantPhone: false,
    requiresParcelOrScr: false,
    requiresPerjuryClause: false,
    affidavitWindowDays: null,
    mandatoryNoticeKeywords: Object.freeze({
      conditional: Object.freeze(['713.20', 'CONDITIONED']),
      unconditional: Object.freeze(['713.20', 'UNCONDITIONALLY'])
    }),
    conditionalNotice:
      'NOTICE PURSUANT TO FLA. STAT. § 713.20(7): THIS WAIVER AND RELEASE OF LIEN IS EXPRESSLY CONDITIONED UPON ACTUAL RECEIPT AND COLLECTION OF FUNDS IN THE EXACT CONSIDERATION SUM STATED BELOW. THIS PROGRESS RELEASE DOES NOT COVER RETENTION OR LABOR, SERVICES, OR MATERIALS FURNISHED AFTER THE DATE SPECIFIED.',
    unconditionalNotice:
      'NOTICE TO LIENOR (FLA. STAT. § 713.20): THIS DOCUMENT UNCONDITIONALLY WAIVES AND RELEASES YOUR CONSTRUCTION LIEN RIGHTS TO THE EXTENT SPECIFIED BELOW. DO NOT EXECUTE AN UNCONDITIONAL RELEASE UNLESS CLEARED PAYMENT HAS BEEN RECEIVED.'
  }),

  GA: Object.freeze({
    code: 'GA',
    name: 'Georgia',
    statuteBase: 'O.C.G.A. § 44-14-366 (2021 SB 315 90-Day Rule)',
    citations: Object.freeze({
      conditional_progress: 'O.C.G.A. § 44-14-366(c)',
      unconditional_progress: 'O.C.G.A. § 44-14-366(c)',
      conditional_final: 'O.C.G.A. § 44-14-366(d)',
      unconditional_final: 'O.C.G.A. § 44-14-366(d)'
    }),
    headings: Object.freeze({
      conditional_progress: 'INTERIM WAIVER AND RELEASE UPON PAYMENT',
      unconditional_progress: 'UNCONDITIONAL INTERIM WAIVER AND RELEASE UPON PAYMENT',
      conditional_final: 'WAIVER AND RELEASE UPON FINAL PAYMENT',
      unconditional_final: 'UNCONDITIONAL WAIVER AND RELEASE UPON FINAL PAYMENT'
    }),
    requiresNotary: false,
    optionalNotaryOrDeclaration: false,
    requiresWitness: true,
    requiresClaimantPhone: false,
    requiresParcelOrScr: false,
    requiresPerjuryClause: false,
    affidavitWindowDays: 90,
    mandatoryNoticeKeywords: Object.freeze({
      conditional: Object.freeze(['90 DAYS', 'AFFIDAVIT OF NONPAYMENT']),
      unconditional: Object.freeze(['90 DAYS', 'AFFIDAVIT OF NONPAYMENT'])
    }),
    conditionalNotice:
      'NOTICE: WHEN YOU EXECUTE AND SUBMIT THIS DOCUMENT, YOU SHALL BE CONCLUSIVELY DEEMED TO HAVE WAIVED AND RELEASED ANY AND ALL LIENS AND CLAIMS OF LIENS UPON THE FOREGOING DESCRIBED PROPERTY AND ANY RIGHTS REGARDING ANY LABOR OR MATERIAL BOND REGARDING THE SAID PROPERTY TO THE EXTENT (AND ONLY TO THE EXTENT) SET FORTH ABOVE, EVEN IF YOU HAVE NOT ACTUALLY RECEIVED SUCH PAYMENT, 90 DAYS AFTER THE DATE STATED ABOVE UNLESS YOU FILE AN AFFIDAVIT OF NONPAYMENT PRIOR TO THE EXPIRATION OF SUCH 90 DAY PERIOD.',
    unconditionalNotice:
      'NOTICE: WHEN YOU EXECUTE AND SUBMIT THIS DOCUMENT, YOU SHALL BE CONCLUSIVELY DEEMED TO HAVE WAIVED AND RELEASED ANY AND ALL LIENS AND CLAIMS OF LIENS UPON THE FOREGOING DESCRIBED PROPERTY AND ANY RIGHTS REGARDING ANY LABOR OR MATERIAL BOND REGARDING THE SAID PROPERTY TO THE EXTENT SET FORTH ABOVE. UNDER O.C.G.A. § 44-14-366, UNPAID CLAIMANTS MUST FILE AN AFFIDAVIT OF NONPAYMENT WITHIN 90 DAYS OF EXECUTION.'
  }),

  AZ: Object.freeze({
    code: 'AZ',
    name: 'Arizona',
    statuteBase: 'A.R.S. § 33-1008',
    citations: Object.freeze({
      conditional_progress: 'A.R.S. § 33-1008(D)(1)',
      unconditional_progress: 'A.R.S. § 33-1008(D)(2)',
      conditional_final: 'A.R.S. § 33-1008(D)(3)',
      unconditional_final: 'A.R.S. § 33-1008(D)(4)'
    }),
    headings: Object.freeze({
      conditional_progress: 'CONDITIONAL WAIVER AND RELEASE ON PROGRESS PAYMENT',
      unconditional_progress: 'UNCONDITIONAL WAIVER AND RELEASE ON PROGRESS PAYMENT',
      conditional_final: 'CONDITIONAL WAIVER AND RELEASE ON FINAL PAYMENT',
      unconditional_final: 'UNCONDITIONAL WAIVER AND RELEASE ON FINAL PAYMENT'
    }),
    requiresNotary: false,
    optionalNotaryOrDeclaration: false,
    requiresWitness: false,
    requiresClaimantPhone: false,
    requiresParcelOrScr: false,
    requiresPerjuryClause: false,
    affidavitWindowDays: null,
    mandatoryNoticeKeywords: Object.freeze({
      conditional: Object.freeze(['33-1008', 'PAID BY THE BANK']),
      unconditional: Object.freeze(['UNCONDITIONALLY', 'EVEN IF YOU HAVE NOT BEEN PAID'])
    }),
    conditionalNotice:
      "STATUTORY NOTICE (A.R.S. § 33-1008): THIS DOCUMENT BECOMES EFFECTIVE TO RELEASE MECHANIC'S LIEN, STOP NOTICE, AND BOND RIGHTS ONLY ON RECEIPT OF A CHECK IN THE EXACT SUM STATED BELOW PROPERLY ENDORSED AND PAID BY THE BANK ON WHICH IT IS DRAWN.",
    unconditionalNotice:
      'NOTICE: THIS DOCUMENT WAIVES RIGHTS UNCONDITIONALLY AND STATES THAT YOU HAVE BEEN PAID FOR GIVING UP THOSE RIGHTS. THIS DOCUMENT IS ENFORCEABLE AGAINST YOU IF YOU SIGN IT, EVEN IF YOU HAVE NOT BEEN PAID. IF YOU HAVE NOT BEEN PAID, USE A CONDITIONAL RELEASE FORM.'
  }),

  MI: Object.freeze({
    code: 'MI',
    name: 'Michigan',
    statuteBase: 'MCL § 570.1115(9)',
    citations: Object.freeze({
      conditional_progress: 'MCL § 570.1115(9)(a)',
      unconditional_progress: 'MCL § 570.1115(9)(b)',
      conditional_final: 'MCL § 570.1115(9)(c)',
      unconditional_final: 'MCL § 570.1115(9)(d)'
    }),
    headings: Object.freeze({
      conditional_progress: 'PARTIAL CONDITIONAL WAIVER OF CONSTRUCTION LIEN',
      unconditional_progress: 'PARTIAL UNCONDITIONAL WAIVER OF CONSTRUCTION LIEN',
      conditional_final: 'FULL CONDITIONAL WAIVER OF CONSTRUCTION LIEN',
      unconditional_final: 'FULL UNCONDITIONAL WAIVER OF CONSTRUCTION LIEN'
    }),
    requiresNotary: false,
    optionalNotaryOrDeclaration: false,
    requiresWitness: false,
    requiresClaimantPhone: true,
    requiresParcelOrScr: false,
    requiresPerjuryClause: false,
    affidavitWindowDays: null,
    mandatoryNoticeKeywords: Object.freeze({
      conditional: Object.freeze(['570.1115', 'DO NOT SIGN BLANK']),
      unconditional: Object.freeze(['570.1115', 'DO NOT SIGN BLANK'])
    }),
    conditionalNotice:
      'STATUTORY WARNING (MCL § 570.1115): THIS WAIVER IS CONDITIONED ON ACTUAL PAYMENT OF THE AMOUNT SHOWN BELOW. DO NOT SIGN BLANK OR INCOMPLETE FORMS. RETAIN A COPY.',
    unconditionalNotice:
      'STATUTORY WARNING (MCL § 570.1115): THIS DOCUMENT UNCONDITIONALLY WAIVES YOUR MICHIGAN CONSTRUCTION LIEN RIGHTS FOR WORK PROVIDED THROUGH THE SPECIFIED DATE. DO NOT SIGN BLANK OR INCOMPLETE FORMS. RETAIN A COPY.'
  }),

  MO: Object.freeze({
    code: 'MO',
    name: 'Missouri',
    statuteBase: 'Mo. Rev. Stat. § 429.005',
    citations: Object.freeze({
      conditional_progress: 'Mo. Rev. Stat. § 429.005 (Progress Conditional)',
      unconditional_progress: 'Mo. Rev. Stat. § 429.005 (Progress Unconditional)',
      conditional_final: 'Mo. Rev. Stat. § 429.005 (Final Conditional)',
      unconditional_final: 'Mo. Rev. Stat. § 429.005(1)'
    }),
    headings: Object.freeze({
      conditional_progress: 'CONDITIONAL PARTIAL LIEN WAIVER UPON PROGRESS PAYMENT',
      unconditional_progress: 'UNCONDITIONAL PARTIAL LIEN WAIVER UPON PROGRESS PAYMENT',
      conditional_final: 'CONDITIONAL FINAL LIEN WAIVER UPON FINAL PAYMENT',
      unconditional_final: 'UNCONDITIONAL FINAL LIEN WAIVER (MO. REV. STAT. § 429.005)'
    }),
    requiresNotary: false,
    optionalNotaryOrDeclaration: false,
    requiresWitness: false,
    requiresClaimantPhone: false,
    requiresParcelOrScr: false,
    requiresPerjuryClause: false,
    affidavitWindowDays: null,
    mandatoryNoticeKeywords: Object.freeze({
      conditional: Object.freeze(['429', 'CONTINGENT']),
      unconditional: Object.freeze(['429.005', 'UNCONDITIONAL'])
    }),
    conditionalNotice:
      'NOTICE (MO. REV. STAT. CHAPTER 429): THIS PARTIAL OR FINAL LIEN WAIVER IS EXPRESSLY CONTINGENT UPON ACTUAL RECEIPT AND CLEARANCE OF PAYMENT IN THE EXACT SUM STATED BELOW AND EXCLUDES RETAINAGE AND UNBILLED EXTRA WORK.',
    unconditionalNotice:
      "NOTICE TO CLAIMANT (MO. REV. STAT. § 429.005): THIS UNCONDITIONAL LIEN WAIVER RELEASES MECHANIC'S LIEN RIGHTS UPON REAL PROPERTY IN EXCHANGE FOR PAYMENT ALREADY RECEIVED. AN UNCONDITIONAL FINAL LIEN WAIVER FOR RESIDENTIAL REAL PROPERTY IS NOT VALID UNLESS GIVEN IN EXCHANGE FOR FULL PAYMENT."
  }),

  MS: Object.freeze({
    code: 'MS',
    name: 'Mississippi',
    statuteBase: 'Miss. Code Ann. § 85-7-419',
    citations: Object.freeze({
      conditional_progress: 'Miss. Code Ann. § 85-7-419(c)',
      unconditional_progress: 'Miss. Code Ann. § 85-7-419(c)',
      conditional_final: 'Miss. Code Ann. § 85-7-419(d)',
      unconditional_final: 'Miss. Code Ann. § 85-7-419(d)'
    }),
    headings: Object.freeze({
      conditional_progress: 'INTERIM WAIVER AND RELEASE UPON PAYMENT',
      unconditional_progress: 'UNCONDITIONAL INTERIM WAIVER AND RELEASE UPON PAYMENT',
      conditional_final: 'WAIVER AND RELEASE UPON FINAL PAYMENT',
      unconditional_final: 'UNCONDITIONAL WAIVER AND RELEASE UPON FINAL PAYMENT'
    }),
    requiresNotary: false,
    optionalNotaryOrDeclaration: false,
    requiresWitness: true,
    requiresClaimantPhone: false,
    requiresParcelOrScr: false,
    requiresPerjuryClause: false,
    affidavitWindowDays: 60,
    mandatoryNoticeKeywords: Object.freeze({
      conditional: Object.freeze(['60 DAYS', 'AFFIDAVIT OF NONPAYMENT']),
      unconditional: Object.freeze(['60 DAYS', 'AFFIDAVIT OF NONPAYMENT'])
    }),
    conditionalNotice:
      'NOTICE: WHEN YOU EXECUTE AND SUBMIT THIS DOCUMENT, YOU SHALL BE CONCLUSIVELY DEEMED TO HAVE BEEN PAID IN FULL THE AMOUNT STATED ABOVE, EVEN IF YOU HAVE NOT ACTUALLY RECEIVED SUCH PAYMENT, 60 DAYS AFTER THE DATE STATED ABOVE UNLESS YOU FILE EITHER AN AFFIDAVIT OF NONPAYMENT OR A CLAIM OF LIEN PRIOR TO THE EXPIRATION OF SUCH 60 DAY PERIOD.',
    unconditionalNotice:
      'NOTICE: WHEN YOU EXECUTE AND SUBMIT THIS DOCUMENT, YOU SHALL BE CONCLUSIVELY DEEMED TO HAVE BEEN PAID IN FULL THE AMOUNT STATED ABOVE, EVEN IF YOU HAVE NOT ACTUALLY RECEIVED SUCH PAYMENT, 60 DAYS AFTER THE DATE STATED ABOVE UNLESS YOU FILE EITHER AN AFFIDAVIT OF NONPAYMENT OR A CLAIM OF LIEN PRIOR TO THE EXPIRATION OF SUCH 60 DAY PERIOD.'
  }),

  NV: Object.freeze({
    code: 'NV',
    name: 'Nevada',
    statuteBase: 'NRS 108.2457',
    citations: Object.freeze({
      conditional_progress: 'NRS 108.2457(5)(a)',
      unconditional_progress: 'NRS 108.2457(5)(b)',
      conditional_final: 'NRS 108.2457(5)(c)',
      unconditional_final: 'NRS 108.2457(5)(d)'
    }),
    headings: Object.freeze({
      conditional_progress: 'CONDITIONAL RELEASE UPON PROGRESS PAYMENT',
      unconditional_progress: 'UNCONDITIONAL RELEASE UPON PROGRESS PAYMENT',
      conditional_final: 'CONDITIONAL RELEASE UPON FINAL PAYMENT',
      unconditional_final: 'UNCONDITIONAL RELEASE UPON FINAL PAYMENT'
    }),
    requiresNotary: false,
    optionalNotaryOrDeclaration: false,
    requiresWitness: false,
    requiresClaimantPhone: false,
    requiresParcelOrScr: false,
    requiresPerjuryClause: false,
    affidavitWindowDays: null,
    mandatoryNoticeKeywords: Object.freeze({
      conditional: Object.freeze(['108.2457', 'RECEIPT OF PAYMENT']),
      unconditional: Object.freeze(['UNCONDITIONALLY', 'EVEN IF YOU HAVE NOT BEEN PAID'])
    }),
    conditionalNotice:
      'NOTICE (NRS 108.2457): THIS CONDITIONAL RELEASE BECOMES ENFORCEABLE ONLY UPON RECEIPT OF PAYMENT FROM THE PAYING PARTY IN THE AMOUNT WRITTEN BELOW AND CLEARANCE BY THE DRAWEE BANK.',
    unconditionalNotice:
      'NOTICE: THIS DOCUMENT WAIVES RIGHTS UNCONDITIONALLY AND STATES THAT YOU HAVE BEEN PAID FOR GIVING UP THOSE RIGHTS. THIS DOCUMENT IS ENFORCEABLE AGAINST YOU IF YOU SIGN IT, EVEN IF YOU HAVE NOT BEEN PAID. IF YOU HAVE NOT BEEN PAID, USE A CONDITIONAL RELEASE FORM.'
  }),

  UT: Object.freeze({
    code: 'UT',
    name: 'Utah',
    statuteBase: 'Utah Code Ann. § 38-1a-802',
    citations: Object.freeze({
      conditional_progress: 'Utah Code Ann. § 38-1a-802(4)(b)',
      unconditional_progress: 'Utah Code Ann. § 38-1a-802(4)(b)',
      conditional_final: 'Utah Code Ann. § 38-1a-802(4)(c)',
      unconditional_final: 'Utah Code Ann. § 38-1a-802(4)(c)'
    }),
    headings: Object.freeze({
      conditional_progress: 'UTAH CONDITIONAL WAIVER AND RELEASE UPON PROGRESS PAYMENT',
      unconditional_progress: 'UTAH UNCONDITIONAL WAIVER AND RELEASE UPON PROGRESS PAYMENT',
      conditional_final: 'UTAH WAIVER AND RELEASE UPON FINAL PAYMENT (CONDITIONAL)',
      unconditional_final: 'UTAH UNCONDITIONAL WAIVER AND RELEASE UPON FINAL PAYMENT'
    }),
    requiresNotary: false,
    optionalNotaryOrDeclaration: false,
    requiresWitness: false,
    requiresClaimantPhone: false,
    requiresParcelOrScr: true,
    requiresPerjuryClause: false,
    affidavitWindowDays: null,
    mandatoryNoticeKeywords: Object.freeze({
      conditional: Object.freeze(['38-1A-802', 'CLEARANCE']),
      unconditional: Object.freeze(['38-1A-802', 'UNCONDITIONALLY'])
    }),
    conditionalNotice:
      'NOTICE TO CLAIMANT (UTAH CODE ANN. § 38-1a-802): THIS WAIVER AND RELEASE BECOMES EFFECTIVE ONLY UPON VALID PAYMENT AND FINANCIAL INSTITUTION CLEARANCE OF THE PAYMENT SUM LISTED BELOW. RESTRICTIVE ENDORSEMENTS ON A CHECK ARE VOID UNLESS ACCOMPANIED BY THIS STATUTORY FORM.',
    unconditionalNotice:
      'NOTICE TO CLAIMANT (UTAH CODE ANN. § 38-1a-802): THIS DOCUMENT UNCONDITIONALLY WAIVES AND RELEASES PRECONSTRUCTION OR CONSTRUCTION LIEN RIGHTS TO THE EXTENT OF THE PAYMENT RECEIVED. DO NOT SIGN UNLESS FUNDS HAVE CLEARED.'
  }),

  WY: Object.freeze({
    code: 'WY',
    name: 'Wyoming',
    statuteBase: 'Wyo. Stat. Ann. § 29-10-101',
    citations: Object.freeze({
      conditional_progress: 'Wyo. Stat. Ann. § 29-10-101(a)',
      unconditional_progress: 'Wyo. Stat. Ann. § 29-10-101(a)',
      conditional_final: 'Wyo. Stat. Ann. § 29-10-101(b)',
      unconditional_final: 'Wyo. Stat. Ann. § 29-10-101(b)'
    }),
    headings: Object.freeze({
      conditional_progress: 'WYOMING CONDITIONAL LIEN WAIVER UPON PROGRESS PAYMENT',
      unconditional_progress: 'WYOMING UNCONDITIONAL LIEN WAIVER UPON PROGRESS PAYMENT',
      conditional_final: 'WYOMING CONDITIONAL FINAL LIEN WAIVER',
      unconditional_final: 'WYOMING UNCONDITIONAL FINAL LIEN WAIVER'
    }),
    requiresNotary: true,
    optionalNotaryOrDeclaration: false,
    requiresWitness: false,
    requiresClaimantPhone: false,
    requiresParcelOrScr: false,
    requiresPerjuryClause: false,
    affidavitWindowDays: null,
    mandatoryNoticeKeywords: Object.freeze({
      conditional: Object.freeze(['29-10-101', 'NOTARIZED']),
      unconditional: Object.freeze(['29-10-101', 'NOTARIZED'])
    }),
    conditionalNotice:
      'STATUTORY NOTICE (WYO. STAT. ANN. § 29-10-101): NOTE - THIS DOCUMENT GIVES UP CERTAIN LIEN RIGHTS CONDITIONED UPON ACTUAL RECEIPT OF THE PAYMENT AMOUNT STATED BELOW. THIS DOCUMENT MUST BE NOTARIZED TO BE VALID UNDER WYOMING LAW.',
    unconditionalNotice:
      'STATUTORY NOTICE (WYO. STAT. ANN. § 29-10-101): NOTE - THIS DOCUMENT UNCONDITIONALLY GIVES UP LIEN RIGHTS FOR WORK OR MATERIALS PAID THROUGH THE SPECIFIED DATE. THIS DOCUMENT MUST BE NOTARIZED TO BE VALID UNDER WYOMING LAW.'
  }),

  MA: Object.freeze({
    code: 'MA',
    name: 'Massachusetts',
    statuteBase: 'Mass. Gen. Laws ch. 254, § 32',
    citations: Object.freeze({
      conditional_progress: 'M.G.L. c. 254, § 32 (Conditional Partial)',
      unconditional_progress: 'M.G.L. c. 254, § 32 (Unconditional Partial)',
      conditional_final: 'M.G.L. c. 254, § 32 (Conditional Final)',
      unconditional_final: 'M.G.L. c. 254, § 32 (Unconditional Final)'
    }),
    headings: Object.freeze({
      conditional_progress: 'PARTIAL WAIVER AND SUBORDINATION OF LIEN (CONDITIONAL PROGRESS)',
      unconditional_progress: 'PARTIAL WAIVER AND SUBORDINATION OF LIEN (UNCONDITIONAL PROGRESS)',
      conditional_final: 'FINAL WAIVER AND RELEASE OF LIEN (CONDITIONAL FINAL)',
      unconditional_final: 'FINAL WAIVER AND RELEASE OF LIEN (UNCONDITIONAL FINAL)'
    }),
    requiresNotary: false,
    optionalNotaryOrDeclaration: false,
    requiresWitness: false,
    requiresClaimantPhone: false,
    requiresParcelOrScr: false,
    requiresPerjuryClause: true,
    affidavitWindowDays: null,
    mandatoryNoticeKeywords: Object.freeze({
      conditional: Object.freeze(['254', 'RETAINAGE']),
      unconditional: Object.freeze(['PAINS AND PENALTIES OF PERJURY'])
    }),
    conditionalNotice:
      'STATUTORY NOTICE (M.G.L. c. 254, § 32): THIS PARTIAL OR FINAL WAIVER AND SUBORDINATION OF LIEN IS CONDITIONED UPON ACTUAL RECEIPT AND CLEARANCE OF THE AMOUNT CURRENTLY DUE/PAID STATED BELOW, AND EXPRESSLY RESERVES RETAINAGE HELD TO DATE AND PENDING CHANGE ORDERS.',
    unconditionalNotice:
      "STATUTORY NOTICE (M.G.L. c. 254, § 32): EXECUTED UNDER THE PAINS AND PENALTIES OF PERJURY. THIS WAIVER ACKNOWLEDGES ACTUAL RECEIPT OF THE AMOUNT PAID AND WAIVES MECHANIC'S LIEN RIGHTS UNDER M.G.L. CHAPTER 254 THROUGH THE SPECIFIED DATE."
  })
});

export const STATUTORY_STATE_CODES = Object.freeze(Object.keys(STATUTORY_STATES));

/**
 * Look up a statutory state specification by 2-letter US state postal code.
 * @param {string} stateCode
 * @returns {object|null}
 */
export function getStatutoryState(stateCode) {
  if (typeof stateCode !== 'string') return null;
  const key = stateCode.trim().toUpperCase();
  return STATUTORY_STATES[key] || null;
}

/**
 * Returns true if the 2-letter state code is one of the 12 US statutory lien waiver states.
 * @param {string} stateCode
 * @returns {boolean}
 */
export function isStatutoryState(stateCode) {
  return getStatutoryState(stateCode) !== null;
}
