# CAT-REQ-001 Phase 1: seller category requests

**Status:** Phase 1 backend foundation is committed at `51096ee`; database-backed behavior is not tested. Phase 2 seller UI is approved for bounded local implementation and review and is currently uncommitted. No migration execution, deployment or merge is authorized by this specification.

## Phase 1 contract

Both endpoints use the existing `Authorization: Bearer <token>` convention and require an authenticated, active account whose role is `seller`. Responses are JSON; clients should send `Accept: application/json`.

`POST /api/category-requests` accepts only `name` and optional `description`. The server collapses whitespace in the name, trims it, and requires a nonempty string of at most 120 characters. Description may be null or a string of at most 1,000 characters. Extra fields, including ownership, status, reviewer, approval and category IDs, are rejected, including when null. The server assigns the seller and `pending` status. A successful response is `201` with `data` containing `category_request_id`, `proposed_name`, `description`, `status`, `created_at` and `updated_at`. Timestamps are ISO 8601 strings or null.

Submission is limited to five attempts per minute per client IP using a dedicated named Laravel limiter, in addition to the existing API limit. It returns `429` when exceeded; invalid or unauthorized attempts count toward the limit. Shared IPs can share this quota, and proxy/cache configuration must be verified before release.

`GET /api/category-requests/mine?page=1` returns Laravel pagination with `data` containing the same request fields, `current_page`, `per_page` (15), `last_page`, `total` and pagination links. Results are limited to the authenticated seller and ordered by `created_at` descending, then request ID descending. A client-supplied seller ID cannot select another owner. No user profile or token fields are returned.

Missing or invalid tokens return `401`; inactive users or roles other than seller return `403`; invalid input returns `422`. Phase 1 implemented no approval, rejection, category creation, product change, UI or notification. Existing Category and Product endpoints remain separate.

## Phase 2 seller interface

The local Product Management UI adds seller-only entry points beside both Product category selectors and near Create Product. One separate panel submits `name` and `description` and lists the signed-in seller's paginated history. It displays status, submitted date and last updated date, not a reviewer, review date or rejection reason. Request names and IDs never populate the Product category selector. It preserves the Product forms while the panel is open and shows appropriate loading, validation, authentication, rate-limit and unavailable states. A failed or timed-out submission may have been saved; the UI does not automatically retry and offers history refresh. Duplicate requests are permitted by the current API.

**Evidence limits:** The interface has only offline mocked coverage; browser, accessibility, real API and database-backed behavior are not verified. The Phase 1 migration has not been executed under this task. See `docs/TESTING.md` for actual checks and `docs/HANDOFF.md` for review status.

## Provisional decisions and release gates

- **Duplicates:** Multiple requests for the same name are permitted, including by the same seller. This is an implementation default for owner review, not a final approval or catalog uniqueness policy.
- **Retention:** The migration makes `seller_id` nullable and sets it to null when the user is deleted, retaining the request without a duplicate seller profile. This retention/deletion design requires final owner review before migration execution; subsequent privacy, account deletion and retention policy decisions may require a different design.
- The migration has no category foreign key and does not modify `categories`. It has not been executed. Confirm actual schema compatibility and migration/rollback behavior in an independently verified, separately authorized disposable environment before execution.
- Future approval needs an owner-approved duplicate/normalization policy and database-enforced uniqueness coordinated with ordinary category creation and rename. Existing legacy Category approval handlers must not be reactivated by this work.
- The guarded feature tests are not authorization to use a database. A matching test schema name or loopback connection is not proof of isolation. External isolation verification, separate owner authorization, a suitable restricted account and an already prepared schema are required before database-backed tests.
