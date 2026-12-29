import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(__dirname, '..');
const CLI_PATH = join(REPO_ROOT, 'bin', 'g702-check.mjs');

function runCli(args, stdinText = null) {
  return spawnSync(process.execPath, [CLI_PATH, ...args], {
    input: stdinText ?? undefined,
    encoding: 'utf8'
  });
}

function walkRepoFiles(dir, out = []) {
  for (const entry of readdirSync(dir)) {
    if (entry === '.git' || entry === 'node_modules') continue;
    const full = join(dir, entry);
    const st = statSync(full);
    if (st.isDirectory()) {
      walkRepoFiles(full, out);
    } else if (st.isFile()) {
      out.push(full);
    }
  }
  return out;
}

test('31. CLI --states --json lists all 12 statutory states with exit code 0', () => {
  const res = runCli(['--states', '--json']);
  assert.equal(res.status, 0);
  const parsed = JSON.parse(res.stdout);
  assert.equal(parsed.count, 12);
  assert.equal(parsed.states.length, 12);
  assert.ok(parsed.states.some((s) => s.code === 'CA'));
  assert.ok(parsed.states.some((s) => s.code === 'WY' && s.requiresNotary === true));
});

test('32. CLI --waiver validates valid payload via stdin with exit code 0 and JSON output', () => {
  const payload = JSON.stringify({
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
    expectedPaymentDue: '$42,350.00'
  });
  const res = runCli(['--waiver', '-', '--json'], payload);
  assert.equal(res.status, 0);
  const parsed = JSON.parse(res.stdout);
  assert.equal(parsed.valid, true);
  assert.equal(parsed.citation, 'Cal. Civ. Code § 8132');
});

test('33. CLI --waiver returns exit code 1 on invalid waiver (WY missing notary)', () => {
  const payload = JSON.stringify({
    state: 'WY',
    waiverType: 'conditional_progress',
    claimantName: 'Frontier Electric LLC',
    customerName: 'Summit GC Inc.',
    ownerName: 'Cheyenne Logistics LP',
    jobLocation: '100 Capitol Ave, Cheyenne, WY 82001',
    signerName: 'Alex Morgan',
    throughDate: '2026-10-31',
    amount: '$12,000.00'
  });
  const res = runCli(['--waiver', '-', '--json'], payload);
  assert.equal(res.status, 1);
  const parsed = JSON.parse(res.stdout);
  assert.equal(parsed.valid, false);
  assert.ok(parsed.errors.some((e) => e.code === 'WAIVER_WY_NOTARY_REQUIRED'));
});

test('34. CLI --g702 validates balanced draw (exit 0) and catches $0.01 float drift (exit 1)', () => {
  const validPayload = JSON.stringify({
    originalContractSum: '$100,000.00',
    netChangeOrders: '$5,000.00',
    contractSumToDate: '$105,000.00',
    totalCompletedAndStored: '$50,000.00',
    retainageRate: 10,
    totalRetainage: '$5,000.00',
    totalEarnedLessRetainage: '$45,000.00',
    lessPreviousCertificates: '$20,000.00',
    currentPaymentDue: '$25,000.00',
    balanceToFinish: '$60,000.00'
  });
  const passRes = runCli(['--g702', '-', '--json'], validPayload);
  assert.equal(passRes.status, 0);
  assert.equal(JSON.parse(passRes.stdout).valid, true);

  const driftPayload = JSON.stringify({
    originalContractSum: '$100,000.00',
    netChangeOrders: '$0.00',
    contractSumToDate: '$100,000.00',
    totalCompletedAndStored: '$33,333.35',
    retainageRate: 10,
    totalRetainage: '$3,333.33',
    totalEarnedLessRetainage: '$30,000.02',
    lessPreviousCertificates: '$10,000.00',
    currentPaymentDue: '$20,000.02',
    balanceToFinish: '$69,999.98'
  });
  const failRes = runCli(['--g702', '-', '--json'], driftPayload);
  assert.equal(failRes.status, 1);
  const parsedFail = JSON.parse(failRes.stdout);
  assert.equal(parsedFail.valid, false);
  assert.ok(parsedFail.errors.some((e) => e.code === 'G702_LINE5_RETAINAGE_MISMATCH'));
});

test('35. CLI handles --help (exit 0) and unknown flags / invalid JSON (exit 1)', () => {
  const helpRes = runCli(['--help']);
  assert.equal(helpRes.status, 0);
  assert.match(helpRes.stdout, /Usage:/);

  const badFlag = runCli(['--unknown-flag']);
  assert.equal(badFlag.status, 1);

  const badJson = runCli(['--g702', '-', '--json'], '{invalid-json');
  assert.equal(badJson.status, 1);
  assert.equal(JSON.parse(badJson.stdout).valid, false);
});

test('36. OPSEC red-team scan: zero npm dependencies, zero CJK chars, zero local paths, zero personal emails or secrets', () => {
  const pkg = JSON.parse(readFileSync(join(REPO_ROOT, 'package.json'), 'utf8'));
  assert.equal(pkg.type, 'module');
  assert.deepEqual(pkg.dependencies, {});
  assert.equal(pkg.license, 'MIT');
  assert.equal(pkg.homepage, 'https://payappsync.com');

  const files = walkRepoFiles(REPO_ROOT);
  assert.ok(files.length >= 9, `Expected >= 9 repo files, found ${files.length}`);

  const localUserPath = ['/', 'Users', '/'].join('');
  const cjkRegex = /[\u4e00-\u9fff\u3000-\u303f\uff00-\uffef]/;
  const gmailRegex = /[a-z0-9._%+-]+@gmail\.com/i;
  const secretRegex = new RegExp(
    [
      'ghp_[A-Za-z0-9]{20,}',
      'github_pat_[A-Za-z0-9_]{20,}',
      'sk-[A-Za-z0-9]{20,}',
      'AKIA[0-9A-Z]{16}',
      'creem_live_[A-Za-z0-9]+'
    ].join('|')
  );

  for (const filePath of files) {
    const content = readFileSync(filePath, 'utf8');
    const rel = filePath.slice(REPO_ROOT.length + 1);
    assert.equal(cjkRegex.test(content), false, `OPSEC violation: CJK character found in ${rel}`);
    assert.equal(content.includes(localUserPath), false, `OPSEC violation: local home path found in ${rel}`);
    assert.equal(gmailRegex.test(content), false, `OPSEC violation: personal Gmail found in ${rel}`);
    assert.equal(secretRegex.test(content), false, `OPSEC violation: secret token prefix found in ${rel}`);
  }
});
