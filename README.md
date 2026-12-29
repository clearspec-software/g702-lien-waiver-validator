# g702-lien-waiver-validator

**Zero-dependency ESM validator for 12-state US statutory construction lien waivers and AIA G702 / G703 integer-cent (`$0.01`) retainage balancing (Node.js 18+ & Browser).**

Catch Accounts Payable (AP) draw rejection triggers before submission: penny-drift from Excel floating-point retainage formulas, mismatched progress waiver through-dates, missing mandatory statutory notice text, premature final waivers, and state-specific execution gates (Wyoming mandatory notary, Georgia 90-day / Mississippi 60-day Affidavit of Nonpayment witness blocks, Michigan claimant phone, Massachusetts perjury attestation).

---

## 10-Second Quickstart

### Node.js CLI (`0` npm dependencies)

```bash
# List all 12 supported US statutory lien waiver states
node bin/g702-check.mjs --states

# Validate a 12-state statutory lien waiver JSON file (exit code 0 = pass, 1 = fail)
node bin/g702-check.mjs --waiver ./waiver.json

# Validate an AIA G702 / G703 pay application with machine-readable JSON output
node bin/g702-check.mjs --g702 ./payapp.json --json

# Pipe JSON directly via stdin
echo '{"originalContractSum":"$100,000.00","netChangeOrders":"$5,000.00","contractSumToDate":"$105,000.00","totalCompletedAndStored":"$50,000.00","retainageRate":10,"totalRetainage":"$5,000.00","totalEarnedLessRetainage":"$45,000.00","lessPreviousCertificates":"$20,000.00","currentPaymentDue":"$25,000.00","balanceToFinish":"$60,000.00"}' \
  | node bin/g702-check.mjs --g702 - --json
```

### JavaScript (ESM) API — Node.js 18+ & Browser

```js
import {
  validateLienWaiver,
  validateG702,
  parseToCents,
  formatCents,
} from "./src/index.mjs";

// 1. Validate a California Conditional Progress Lien Waiver (Cal. Civ. Code § 8132)
const waiverResult = validateLienWaiver({
  state: "CA",
  waiverType: "conditional_progress",
  claimantName: "Pacific Mechanical Subcontractors LLC",
  customerName: "Apex Commercial Builders, Inc.",
  ownerName: "Bayview Medical Center LP",
  jobLocation: "450 Sutter St, San Francisco, CA 94108",
  signerName: "Jordan Alvarez",
  throughDate: "2026-10-31",
  periodTo: "2026-10-31",
  amount: "$42,350.00",
  expectedPaymentDue: "$42,350.00",
});
// => { valid: true, state: "CA", citation: "Cal. Civ. Code § 8132", errors: [], warnings: [], ... }

// 2. Catch an Excel $0.01 floating-point retainage drift on an AIA G702 / G703 draw
const g702Result = validateG702({
  originalContractSum: "$100,000.00",
  netChangeOrders: "-$2,500.00",
  contractSumToDate: "$97,500.00",
  totalCompletedAndStored: "$33,333.35",
  retainageRate: 10,
  totalRetainage: "$3,333.33", // Excel float truncation! Exact half-up cent is $3,333.34
  totalEarnedLessRetainage: "$30,000.02",
  lessPreviousCertificates: "$10,000.00",
  currentPaymentDue: "$20,000.02",
  balanceToFinish: "$67,499.98",
});
// => valid: false
// => errors[0].code === "G702_LINE5_RETAINAGE_MISMATCH" (diffCents: -1 -> -$0.01)
```

---

## 12-State Statutory Lien Waiver Quick-Reference Matrix

Twelve US states mandate statutory lien waiver forms or statutory wording. Altering mandatory notice text or omitting state-specific execution blocks can render a waiver unenforceable or trigger GC Accounts Payable rejection:

| State | Primary Statute | Conditional Progress | Unconditional Progress | Conditional Final | Unconditional Final | Special Statutory Execution Rules |
| --- | --- | --- | --- | --- | --- | --- |
| **CA** (California) | `Cal. Civ. Code §§ 8132–8138` | `§ 8132` | `§ 8134` | `§ 8136` | `§ 8138` | Mandatory uppercase `NOTICE` / `NOTICE TO CLAIMANT` block; explicit Maker of Check & Payee |
| **TX** (Texas) | `Tex. Prop. Code § 53.284` | `§ 53.284(b)` | `§ 53.284(c)` | `§ 53.284(d)` | `§ 53.284(e)` | Post-2022 HB 2237 (`§ 53.281(b)`): notary no longer required for contracts on/after Jan 1, 2022 |
| **FL** (Florida) | `Fla. Stat. § 713.20` | `§ 713.20(4) & (7)` | `§ 713.20(4)` | `§ 713.20(5) & (7)` | `§ 713.20(5)` | Conditional language (`§ 713.20(7)`) must expressly tie release to payment clearance |
| **GA** (Georgia) | `O.C.G.A. § 44-14-366` | `§ 44-14-366(c)` | `§ 44-14-366(c)` | `§ 44-14-366(d)` | `§ 44-14-366(d)` | **Witness required**; **90-day Affidavit of Nonpayment** window (2021 SB 315) |
| **AZ** (Arizona) | `A.R.S. § 33-1008` | `§ 33-1008(D)(1)` | `§ 33-1008(D)(2)` | `§ 33-1008(D)(3)` | `§ 33-1008(D)(4)` | Statutory notice required; bank clearance condition on conditional forms |
| **MI** (Michigan) | `MCL § 570.1115(9)` | `§ 570.1115(9)(a)` | `§ 570.1115(9)(b)` | `§ 570.1115(9)(c)` | `§ 570.1115(9)(d)` | **Claimant phone number** required; "DO NOT SIGN BLANK OR INCOMPLETE FORMS" warning |
| **MO** (Missouri) | `Mo. Rev. Stat. § 429.005` | `§ 429.005` (Cond. Partial) | `§ 429.005` (Uncond. Partial) | `§ 429.005` (Cond. Final) | `§ 429.005(1)` | Statutory unconditional final waiver rules for residential real property |
| **MS** (Mississippi) | `Miss. Code Ann. § 85-7-419` | `§ 85-7-419(c)` | `§ 85-7-419(c)` | `§ 85-7-419(d)` | `§ 85-7-419(d)` | **Witness required**; **60-day Affidavit of Nonpayment** or Claim of Lien window |
| **NV** (Nevada) | `NRS 108.2457` | `108.2457(5)(a)` | `108.2457(5)(b)` | `108.2457(5)(c)` | `108.2457(5)(d)` | Strict statutory form text; drawee bank clearance wording on conditional forms |
| **UT** (Utah) | `Utah Code Ann. § 38-1a-802` | `§ 38-1a-802(4)(b)` | `§ 38-1a-802(4)(b)` | `§ 38-1a-802(4)(c)` | `§ 38-1a-802(4)(c)` | Property Tax Parcel / State Construction Registry (SCR) identifier; restrictive endorsements void |
| **WY** (Wyoming) | `Wyo. Stat. Ann. § 29-10-101` | `§ 29-10-101(a)` | `§ 29-10-101(a)` | `§ 29-10-101(b)` | `§ 29-10-101(b)` | **Mandatory Notarization** required by statute for lien waiver validity |
| **MA** (Massachusetts) | `Mass. Gen. Laws ch. 254, § 32` | `c. 254, § 32` (Cond.) | `c. 254, § 32` (Uncond.) | `c. 254, § 32` (Cond.) | `c. 254, § 32` (Uncond.) | Signed **under the pains and penalties of perjury**; reserves retainage & pending COs |

---

## AIA G702 / G703 Integer-Cent Balancing Formula

Standard spreadsheets evaluate retainage in IEEE-754 binary floating-point, where `SUM(ROUND(...))` across 40 Schedule of Values rows frequently diverges from `Line 4 * Retainage%` by **`$0.01` or `$0.02`**—causing automated GC AP portals (Procore, Textura, GCPay) to reject the draw.

`validateG702` computes every line in **exact integer cents** and **integer basis points** (`10.00% = 1000 bps`):

| G702 Line | Field | Exact Integer-Cent Formula |
| --- | --- | --- |
| **Line 1** | Original Contract Sum | `L1` (non-negative integer cents) |
| **Line 2** | Net Change by Change Orders | `L2` (positive, zero, or negative for deductive COs) |
| **Line 3** | Contract Sum to Date | `L3 = L1 + L2` (must equal `SUM(G703 Col C Scheduled Value)`) |
| **Line 4** | Total Completed & Stored to Date | `L4 = SUM(G703 Col D + Col E + Col F)` (must not exceed `L3`) |
| **Line 5** | Total Retainage | `L5 = roundHalfUp(Work * WorkBps / 10000) + roundHalfUp(Stored * StoredBps / 10000)` or `SUM(G703 Line Retainage)` |
| **Line 6** | Total Earned Less Retainage | `L6 = L4 - L5` |
| **Line 7** | Less Previous Certificates for Payment | `L7 >= 0` |
| **Line 8** | Current Payment Due | `L8 = L6 - L7` (must penny-sync to Lien Waiver check amount) |
| **Line 9** | Balance to Finish, Including Retainage | `L9 = L3 - L6` |

---

## Tool Selection: Validator Library/CLI vs. Local Batch PDF Generation

Use `g702-lien-waiver-validator` when you need deterministic JSON/CLI validation in ERP scripts, web forms, or CI checks. When you need to convert raw **CSV / Excel Schedule of Values** spreadsheets directly into ready-to-submit **G702/G703 PDF packages + penny-synced 12-state statutory lien waiver PDFs** without uploading sensitive contract pricing to cloud servers, compare the two workflows:

| Capability | `g702-lien-waiver-validator` (This Repo) | [PayAppSync](https://payappsync.com) |
| --- | --- | --- |
| **Primary Use Case** | Validate 12-state lien waiver JSON payloads & G702/G703 integer-cent math in code or CLI | Convert **CSV / Excel Schedule of Values** into print-ready **G702/G703 PDFs + penny-synced 12-state statutory lien waivers** |
| **Runtime & Privacy** | Local Node.js 18+ or Browser (`0` network calls) | **100% browser-local** (`0 Bytes Uploaded` — contract & SOV data never leaves your device) |
| **Setup Required** | Node.js ≥ 18 (zero npm dependencies) | None (runs directly in any modern desktop browser) |
| **Pricing** | Free & open source (MIT) | First draw **`$0`** watermark-free preview; **`$39` / `$49`** one-time pass (no monthly subscription) |
| **Best For** | Developers, construction ERP integrators, automated AP pre-flight checks | Subcontractors, project accountants, and billing coordinators submitting monthly draws |

---

## FAQ

### 1. Why does a `$0.01` retainage rounding error cause GC Accounts Payable to reject a pay application?
Most GC accounting portals cross-check `Line 4 - Line 5 = Line 6`, `Line 6 - Line 7 = Line 8`, and `Lien Waiver Check Amount === Line 8` to the exact cent. When Excel sums unrounded float cells on G703, the displayed line totals can differ from the underlying sum by `$0.01` or `$0.02`. Performing all arithmetic in integer cents eliminates floating-point drift completely.

### 2. When should I use a Conditional vs. Unconditional Lien Waiver?
- Use a **Conditional Waiver** (`conditional_progress` or `conditional_final`) whenever you are submitting a pay application **before** funds have cleared your bank account. It takes effect only upon actual receipt and clearance of the check/ACH.
- Use an **Unconditional Waiver** (`unconditional_progress` or `unconditional_final`) **only after** cleared funds are in your bank account—signing an unconditional waiver before payment is legally enforceable against you in states like California (`Cal. Civ. Code § 8134`) and Texas (`Tex. Prop. Code § 53.284`).

### 3. Does this tool upload project financials or require external APIs?
No. Both `g702-lien-waiver-validator` and [PayAppSync](https://payappsync.com) execute 100% locally with zero server uploads (`0 Bytes Uploaded`).

---

## Running Tests

```bash
node --test tests/*.test.mjs
```

## Disclaimer

Independent construction accounting software by ClearSpec Software; not affiliated with or endorsed by The American Institute of Architects (AIA®). Statutory citations and validation checks are provided for operational pre-flight verification and do not constitute legal advice.

## License

MIT © 2026 ClearSpec Software. See [LICENSE](./LICENSE).
