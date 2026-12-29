# Publish Checklist (`g702-lien-waiver-validator`)

Complete every step below **before** creating a public GitHub repository or pushing commits.

## 1. Verify GitHub CLI Account Identity (Anti-Doxxing Gate)

```bash
gh auth status
```

- Confirm the active GitHub account is **`clearspec-software`** (brand account).
- **STOP** if `gh auth status` shows a personal account, personal email, or employer-linked account. Run `gh auth switch -u clearspec-software` before executing any remote command, and switch back afterward if needed.

## 2. Verify Local Git Author & Clean Commit History

```bash
git config --local user.name
git config --local user.email
git log --format="%h %an <%ae> %s" -n 5
```

Expected values:
- `user.name`: `ClearSpec Software`
- `user.email`: `support@payappsync.com`

## 3. Run Full Test Suite & OPSEC Privacy Scan

```bash
node --test tests/*.test.mjs
```

Confirm all tests pass (`>= 32` tests, `0` failures) including the repository-wide OPSEC red-team scan (zero personal names, zero local absolute paths, zero personal emails, zero non-English text, zero npm dependencies).

## 4. Create Public Repository & Push (Manual Approval Required)

```bash
gh repo create clearspec-software/g702-lien-waiver-validator \
  --public \
  --source=. \
  --remote=origin \
  --homepage "https://payappsync.com" \
  --description "Zero-dependency validator for 12-state US statutory construction lien waivers and AIA G702/G703 integer-cent retainage balancing (ESM, Node 18+ & Browser)." \
  --push
```

## 5. Apply Recommended GitHub Topics (10 Topics)

Recommended topics:
`lien-waiver`, `aia-g702`, `g703`, `construction-billing`, `schedule-of-values`, `retainage`, `subcontractor`, `california-civil-code-8132`, `texas-property-code`, `pay-application`

```bash
gh repo edit clearspec-software/g702-lien-waiver-validator \
  --homepage "https://payappsync.com" \
  --add-topic lien-waiver \
  --add-topic aia-g702 \
  --add-topic g703 \
  --add-topic construction-billing \
  --add-topic schedule-of-values \
  --add-topic retainage \
  --add-topic subcontractor \
  --add-topic california-civil-code-8132 \
  --add-topic texas-property-code \
  --add-topic pay-application
```

## 6. Post-Publish Verification

- Verify `README.md` renders cleanly on GitHub (12-state matrix table, G702 formula table, code blocks, links to `https://payappsync.com`).
- Verify `LICENSE` is detected by GitHub as `MIT License`.
- Verify repository Homepage is `https://payappsync.com` and all 10 Topics are active.
- Switch `gh` CLI back to your default account if you switched temporarily for publishing.
