#!/usr/bin/env node
/**
 * g702-check CLI
 *
 * Zero-dependency CLI for validating 12-state US statutory lien waivers and
 * AIA G702/G703 integer-cent progress payment applications.
 *
 * Exit codes:
 *   0 = valid (or --help / --states)
 *   1 = validation failed or CLI usage error
 */

import { readFileSync } from 'node:fs';
import {
  STATUTORY_STATES,
  STATUTORY_STATE_CODES,
  validateG702,
  validateLienWaiver
} from '../src/index.mjs';

function printHelp() {
  console.log(`g702-check - Zero-dependency G702/G703 & 12-State Statutory Lien Waiver Validator

Usage:
  g702-check --waiver <file.json> [--json]
  g702-check --g702 <file.json> [--json]
  g702-check --states [--json]
  g702-check --help

Options:
  --waiver <path>   Validate a 12-state statutory lien waiver JSON file (use "-" for stdin)
  --g702 <path>     Validate an AIA G702/G703 pay application JSON file (use "-" for stdin)
  --states          List all 12 supported US statutory lien waiver states and statutes
  --json            Output machine-readable JSON
  -h, --help        Show this help message

Exit Codes:
  0                 Validation passed
  1                 Validation failed or invalid input/arguments`);
}

function readJsonSource(targetPath) {
  const raw = targetPath === '-' ? readFileSync(0, 'utf8') : readFileSync(targetPath, 'utf8');
  return JSON.parse(raw);
}

function printHumanResult(kind, result) {
  const status = result.valid ? 'PASS' : 'FAIL';
  if (kind === 'waiver') {
    console.log(`[${status}] Statutory Lien Waiver (${result.state || 'UNKNOWN'} / ${result.waiverType || 'UNKNOWN'})`);
    if (result.citation) {
      console.log(`  Statute: ${result.citation}`);
    }
    if (result.normalized && result.normalized.amountFormatted) {
      console.log(`  Amount:  ${result.normalized.amountFormatted}`);
    }
  } else {
    console.log(`[${status}] AIA G702 / G703 Integer-Cent Balance Check`);
    if (result.summary) {
      console.log(`  Line 3 Contract Sum to Date:    ${result.summary.line3ContractSumToDate}`);
      console.log(`  Line 4 Completed & Stored:      ${result.summary.line4TotalCompletedAndStored}`);
      console.log(`  Line 5 Total Retainage:         ${result.summary.line5TotalRetainage}`);
      console.log(`  Line 6 Total Earned Less Ret.:  ${result.summary.line6TotalEarnedLessRetainage}`);
      console.log(`  Line 8 Current Payment Due:     ${result.summary.line8CurrentPaymentDue}`);
      console.log(`  Line 9 Balance to Finish:       ${result.summary.line9BalanceToFinish}`);
    }
  }

  if (result.errors.length > 0) {
    console.log(`  Errors (${result.errors.length}):`);
    for (const err of result.errors) {
      console.log(`    - [${err.code}] ${err.message}`);
    }
  }
  if (result.warnings.length > 0) {
    console.log(`  Warnings (${result.warnings.length}):`);
    for (const warn of result.warnings) {
      console.log(`    - [${warn.code}] ${warn.message}`);
    }
  }
}

function main(argv) {
  let mode = null;
  let targetPath = null;
  let jsonOutput = false;

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '-h' || arg === '--help') {
      printHelp();
      process.exit(0);
    } else if (arg === '--json') {
      jsonOutput = true;
    } else if (arg === '--states') {
      mode = 'states';
    } else if (arg === '--waiver') {
      mode = 'waiver';
      targetPath = argv[++i];
    } else if (arg === '--g702') {
      mode = 'g702';
      targetPath = argv[++i];
    } else {
      const msg = `Unknown argument: ${arg}`;
      if (jsonOutput) {
        console.log(JSON.stringify({ valid: false, error: msg }, null, 2));
      } else {
        console.error(`Error: ${msg}\nRun with --help for usage.`);
      }
      process.exit(1);
    }
  }

  if (!mode) {
    printHelp();
    process.exit(1);
  }

  if (mode === 'states') {
    const list = STATUTORY_STATE_CODES.map((code) => ({
      code,
      name: STATUTORY_STATES[code].name,
      statuteBase: STATUTORY_STATES[code].statuteBase,
      requiresNotary: STATUTORY_STATES[code].requiresNotary,
      requiresWitness: STATUTORY_STATES[code].requiresWitness,
      affidavitWindowDays: STATUTORY_STATES[code].affidavitWindowDays
    }));
    if (jsonOutput) {
      console.log(JSON.stringify({ count: list.length, states: list }, null, 2));
    } else {
      console.log(`Supported Statutory Lien Waiver States (${list.length}):`);
      for (const s of list) {
        console.log(`  ${s.code}  ${s.name.padEnd(14)} ${s.statuteBase}`);
      }
    }
    process.exit(0);
  }

  if (!targetPath) {
    const msg = `Missing JSON file path for --${mode}.`;
    if (jsonOutput) {
      console.log(JSON.stringify({ valid: false, error: msg }, null, 2));
    } else {
      console.error(`Error: ${msg}`);
    }
    process.exit(1);
  }

  let payload;
  try {
    payload = readJsonSource(targetPath);
  } catch (err) {
    const msg = `Failed to read/parse JSON from "${targetPath}": ${err.message}`;
    if (jsonOutput) {
      console.log(JSON.stringify({ valid: false, error: msg }, null, 2));
    } else {
      console.error(`Error: ${msg}`);
    }
    process.exit(1);
  }

  const result = mode === 'waiver' ? validateLienWaiver(payload) : validateG702(payload);

  if (jsonOutput) {
    console.log(JSON.stringify(result, null, 2));
  } else {
    printHumanResult(mode, result);
  }

  process.exit(result.valid ? 0 : 1);
}

main(process.argv.slice(2));
