# Hanz-Go system backlog

Tasks are **not approved automatically** because an AI listed them. Only the human owner can approve scope or merge/release.

| ID | Status | Purpose | Owner / next action |
|---|---|---|---|
| AUTH-REGRESSION-001 | **Phase A uncommitted and ChatGPT-reviewed; Phase B local integration PASS - Codex-reported** | Restore reset expiry, transactional single-use and password history; correct delivery and UI handling | Synchronize with Office PC and resume AUTH-BROWSER-01 after verifying the approved local target; manual browser, real email, concurrency and production testing pending. Hostinger and Vercel deployment deferred until local readiness review; see `docs/TESTING.md` and `docs/HANDOFF.md` |
| CAT-REQ-001 Phase 1 | **Committed at `51096ee`; controlled local migration PASS - Codex-reported** | Seller request submission and own history backend foundation | Retention owner-approved; selected local integration PASS - owner-reported. Guarded feature-suite execution and production behavior remain unverified; see `docs/TESTING.md` and `docs/HANDOFF.md` |
| CAT-REQ-001 Phase 2 | **Committed through `fd3906e`; selected local integration PASS - owner-reported** | Seller request interface within Product Management | BROWSER-01/02/03 PASS preserved; ChatGPT/owner documentation review pending. CAT-REQ-001-09 duplicates NOT TESTED / deferred; pagination, rate-limit enforcement, inactive accounts and production behavior NOT TESTED; see `docs/TESTING.md` |
| SYS-001 | **APPROVED local implementation/review; implemented uncommitted** | Address ownership correction and isolated regression coverage, preserving API behavior | ChatGPT and owner review; isolated runtime execution pending; no commit/push yet |
| SYS-002 | PROPOSED | Plan upgrade from unsupported Laravel 10 to a supported version and review third-party package compatibility | ChatGPT architecture review + Codex compatibility assessment |
| SYS-003 | PROPOSED | Establish nonproduction Hostinger environment, test DB/file migration, email and FCM integration, rollback and cutover readiness | Confirm Hostinger plan; human approval before infrastructure work |
| BUG-BRAND-001 | **Simplified implementation approved; local review, manual testing gated** | Seller-owned Brand lifecycle management | Verify disposable target and backup; owner/ChatGPT controlled tests; resolve image cleanup and unverified concurrency safeguards |

**CAT-REQ-001 current evidence, 2026-12-02:** Owner approved retaining Category Requests with `seller_id` set to NULL on referenced seller deletion. MIG-01 records one targeted migration on Office PC local MySQL `ecommerce`, with schema, ledger and preservation checks PASS - Codex-reported. Cases 04, 04B, 05, 06, 07, 08, 10, 11 and 12 are PASS - owner-reported; exact observations and limits are in `docs/TESTING.md`. POST 201 was not independently captured; browser/API observations do not establish direct database row inspection. No tests or database operations repeated for this consolidation; no further execution, commit, push, merge or deployment authorized. Earlier dated reports remain historical. Duplicate policy remains provisional; runtime seller deletion and rollback are not established.

**BUG-BRAND-001 pre-commit corrections, 2026-11-25:** Create Brand role visibility and stale stock protection for product edits were implemented locally. Product edits now require an original-stock field and return 409 for a changed quantity; this is a request-contract change requiring owner review and coordinated frontend/backend versions. Synthetic checks passed; real browser, database and concurrency testing remains gated. The separate absolute-stock endpoint and prior Brand lifecycle risks still require review. See `docs/TESTING.md` and `docs/HANDOFF.md`.

**BUG-BRAND-001 simplified, 2026-11-25:** Local code implements ownership checks, lifecycle actions and transaction/reference checks, with coordinated product assignment, cart and checkout checks. No database writes or integration tests ran. Brand image files remain after deletion because filenames may be shared; safe cleanup is outstanding. Local `ecommerce` connection identity is verified but isolation and backup are not, so manual testing must wait for the required environment checks. See `docs/TESTING.md` and `docs/HANDOFF.md` for actual evidence and risks.

**BUG-BRAND-001 Phase 1, 2026-11-24:** Local metadata confirms InnoDB cascading Brand/Product/history references and no Brand FK/index on `product_edit_requests.brand_id`; the dedicated test schema is absent and isolation/least-privilege account are unverified. No application or database changes. The no-migration approach requires coordinated writers and cannot protect uncoordinated references; schema hardening is the proposed durable option, subject to separate approval and data/rollback review. See `docs/TESTING.md` for the complete metadata table, locking proposal and two-connection test plan; see `docs/HANDOFF.md` for the handoff.

**BUG-BRAND-001, 2026-11-24:** No application code was changed. The approved instruction requires stopping on relationship/security contradictions: repository migrations declare cascading Brand → Product → order/checkout-item relationships and an additional `product_edit_requests.brand_id` without a Brand foreign key. Existing deletion, product assignment and checkout checks require a reviewed concurrency strategy before the requested guarantees can be established. Deployed schema/data are not verified. See `docs/TESTING.md` and `docs/HANDOFF.md` for evidence and next action.

## Approved SYS-001 local integration - 2026-11-19

**Latest owner authorization:** Commit the six approved files and push the existing fix/auth-ui-main-20261118 branch. This supersedes the earlier uncommitted/no-push state below. PHPUnit and conclusive cross-account testing remain pending; the observed 404 does not verify foreign ownership. Merge, deployment and database operations remain unauthorized.

The owner explicitly approved local implementation and review on the existing fix/auth-ui-main-20261118 branch. This supersedes the PROPOSED status above for this bounded integration. Controller corrections and guarded tests from PR #3 are implemented locally, uncommitted. Source checks passed; isolated database execution, ChatGPT review and owner acceptance remain pending. No commit, push, merge or deployment is authorized.

## Suggested acceptance criteria for SYS-001
1. Address owner may read, update and delete their own record with valid authentication.
2. A different authenticated account cannot read, alter or delete an address it does not own.
3. Unauthenticated or invalid-token access is denied.
4. Denied operations do not alter the stored record.
5. Response shape and valid owner flows remain compatible with the current frontend.
6. Tests use an explicitly isolated disposable database; never actual customer records.
7. Codex records exact tests run and results and submits a small reviewable PR. Human approval is required.

**Do not publish detailed vulnerability reproduction steps or customer data in a public issue.** Consider restricting repository visibility while reviewing security-sensitive defects.
