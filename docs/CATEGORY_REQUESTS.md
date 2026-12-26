# CAT-REQ-001 Phase 1: seller category requests

**Status (2026-12-02):** Backend foundation and seller UI/native validation are committed through `fd3906e` (Phase 1 at `51096ee`, Phase 2 at `f13ffcb`). Controlled Office PC migration is PASS - Codex-reported; selected local integration cases are PASS - owner-reported. This update authorizes no further runtime execution, merge or deployment.

## Phase 1 contract

Both endpoints use the existing `Authorization: Bearer <token>` convention and require an authenticated, active account whose role is `seller`. Responses are JSON; clients should send `Accept: application/json`.

`POST /api/category-requests` accepts only `name` and optional `description`. The server collapses whitespace in the name, trims it, and requires a nonempty string of at most 120 characters. Description may be null or a string of at most 1,000 characters. Extra fields, including ownership, status, reviewer, approval and category IDs, are rejected, including when null. The server assigns the seller and `pending` status. A successful response is `201` with `data` containing `category_request_id`, `proposed_name`, `description`, `status`, `created_at` and `updated_at`. Timestamps are ISO 8601 strings or null.

Submission is limited to five attempts per minute per client IP using a dedicated named Laravel limiter, in addition to the existing API limit. It returns `429` when exceeded; invalid or unauthorized attempts count toward the limit. Shared IPs can share this quota, and proxy/cache configuration must be verified before release.

`GET /api/category-requests/mine?page=1` returns Laravel pagination with `data` containing the same request fields, `current_page`, `per_page` (15), `last_page`, `total` and pagination links. Results are limited to the authenticated seller and ordered by `created_at` descending, then request ID descending. A client-supplied seller ID cannot select another owner. No user profile or token fields are returned.

Missing or invalid tokens return `401`; inactive users or roles other than seller return `403`; invalid input returns `422`. Phase 1 implemented no approval, rejection, category creation, product change, UI or notification. Existing Category and Product endpoints remain separate.

## Phase 2 seller interface

The local Product Management UI adds seller-only entry points beside both Product category selectors and near Create Product. One separate panel submits `name` and `description` and lists the signed-in seller's paginated history. It displays status, submitted date and last updated date, not a reviewer, review date or rejection reason. Request names and IDs never populate the Product category selector. It preserves the Product forms while the panel is open and shows appropriate loading, validation, authentication, rate-limit and unavailable states. A failed or timed-out submission may have been saved; the UI does not automatically retry and offers history refresh. Duplicate requests are permitted by the current API.

**Evidence limits / current local results:** In addition to earlier offline coverage, CAT-REQ-001-MIG-01 is PASS - Codex-reported: targeted migration executed once on local MySQL `ecommerce`, with schema, ledger and preservation checks reported passing. CAT-REQ-001-04, 04B, 05, 06, 07, 08, 10, 11 and 12 are PASS - owner-reported; BROWSER-01/02/03 remain PASS - owner-reported. Seller submission/history includes GET 200; POST 201 was not independently captured. Browser/API retrieval and absence observations are not direct database row inspection. CAT-REQ-001-09 duplicates is NOT TESTED / deferred; pagination, rate-limit enforcement, inactive accounts and production behavior remain NOT TESTED. No tests or database operations repeated here. See `docs/TESTING.md` for the case ledger and `docs/HANDOFF.md` for provenance and review status.

## Decisions and remaining release gates

- **Duplicates:** Multiple requests for the same name are permitted, including by the same seller. This is an implementation default for owner review, not a final approval or catalog uniqueness policy.
- **Retention - owner-approved:** Category Requests are retained when the referenced seller account is deleted, and `seller_id` becomes NULL. Verified in code: nullable seller reference with `nullOnDelete()`. Runtime seller deletion was not independently tested here. The migration comment still calls retention provisional; it is outdated and left unchanged under documentation-only scope.
- Verified in code: the migration has no category foreign key and does not modify `categories`. Controlled local execution and schema/ledger/preservation checks are reported PASS under MIG-01, not independently reverified here. Rollback and deployed schema compatibility remain unverified; future database operations require separately approved scope and environment verification.
- Future approval needs an owner-approved duplicate/normalization policy and database-enforced uniqueness coordinated with ordinary category creation and rename. Existing legacy Category approval handlers must not be reactivated by this work.
- The guarded feature tests are not authorization to use a database. A matching test schema name or loopback connection is not proof of isolation. External isolation verification, separate owner authorization, a suitable restricted account and an already prepared schema are required before database-backed tests.
