# Hanz-Go testing and evidence

## Consolidated dashboard and product UI commit - 2026-11-22

**Owner-reported seller testing:** The owner reports completed local seller testing and identifies product creation, pending-product editing, and stock/availability as relevant areas. Individual outcomes, visual observations, test environment, runtime revision and database isolation were not supplied in the current record; no specific pass or failure can be assigned. Codex did not reproduce these manual tests. The historical owner-reported browser observations below concern earlier customer UI changes, not evidence for these four improvements.

**Codex-executed checks:** Node REPL `new vm.Script(...)` passed for the complete dashboard and product scripts. Final Node REPL source assertions passed for the bar chart, Number of Orders legend and axis, scrollable product forms, contextual notice cases, create button states and update request source. PHP 8.2.12 CLI DOM/XPath via inline PowerShell here-string piped to `php` passed for both forms' baseline field contracts, footer placement and notice uniqueness. The first Node REPL invocation reported an inactive-kernel reset and did not execute; retry passed. Earlier synthetic and source checks for each improvement are detailed below and are not browser or real API tests.

**Remaining limitations:** No complete automated regression, rejected-product browser pass, mobile acceptance or security verification is claimed. Browser rendering, actual API/database behavior, asynchronous overlapping modal opens and remaining mode-specific integration need confirmation in an owner-approved isolated environment. Commit and normal branch push were explicitly authorized; merge and production deployment were not.

## UI-PRODUCT-EDIT-002 - local source and synthetic verification, 2026-11-22

**Scope / environment:** Approved contextual edit notice, Windows Home PC `C:/xampp/htdocs/Api-e-commerceProj`, branch `fix/auth-ui-main-20261118`, HEAD `f29779743fae4b12484375e8327514371e0ad04f`. No application API or database access.

- Node REPL `new vm.Script(...)`: PASS for complete `product.js` and `dashboard.js` syntax. `vm.runInNewContext(...)` of the actual edit modal, click and submit-handler source with synthetic products and mocked jQuery, category/brand callbacks, FormData, AJAX and alerts: PASS for exact pending, approved and rejected notices; successive product switches; missing and unexpected statuses; normalized capitalization/whitespace; field and image population; mode titles and button labels. For each mode, mocked 422, retry and success checks passed for loading/restored button state, POST URL, `_method=PUT`, headers, AJAX flags, error message, modal close and refresh. No network request was sent.
- Node REPL source assertions found one notice element and the existing scrollable dialog. Git-blob comparisons after reversing this task's notice changes and normalizing line endings matched the pre-task `product.js` and `product.html` hashes `709fe208c79567cb7ad50bbc0549481297316d99` and `acb635933e26c8c30dc3e2afee28a21056653240`; dashboard hash remained `8f44aec54db9355bb3b77834d179e8bd1fe1a251`. `git diff --check`: PASS. A separate same-session second-pass source and diff review covered notice mapping, fallback, placement, preserved edit/create/dashboard work and request scope; it is not independent QA.
- Check preparation: the first Node REPL call reported an inactive-kernel reset and did not execute. The first source-hash comparison ran after the synthetic assertions passed but failed on CRLF versus Git-normalized LF; the corrected normalized comparison passed.

**Not verified / next action:** No browser, real API or database tests were run. The mocked dropdown callbacks completed immediately; overlapping asynchronous product openings and actual category/brand loading were not exercised. Desktop/mobile rendering, scrolling, focus, image selection and live approval transitions remain unverified. ChatGPT and the owner should review and test using synthetic data in a confirmed isolated environment before acceptance; no commit, push, merge or deployment authorized.

## UI-PRODUCT-CREATE-001 - local source and synthetic verification, 2026-11-22

**Scope / environment:** Approved create-modal UI task on Windows Home PC, `C:/xampp/htdocs/Api-e-commerceProj`, existing branch `fix/auth-ui-main-20261118`, HEAD `f29779743fae4b12484375e8327514371e0ad04f`. The existing uncommitted dashboard and edit-modal work was retained. No application API or database access.

- Node REPL `new vm.Script(...)`: PASS for complete `FrontEnd/assets/js/product.js` and `dashboard.js` syntax.
- Node REPL `vm.runInNewContext(...)` of the actual create submit-handler source with synthetic fields and mocked jQuery, FormData, AJAX and alerts: PASS for missing category validation, HTTP 422 field errors, general failure, retries and success. Checked disabled/submitting and restored labels, POST URL, bearer/Accept headers, FormData form and category/brand values, AJAX flags, notification, reset, modal close and list refresh. No network request was sent; browser native validation was not exercised.
- PHP 8.2.12 CLI DOM/XPath via inline PowerShell here-string piped to `php`: PASS for all eight create form field tags, attributes and select options against `git show HEAD:FrontEnd/product.html`, label associations, required image, modal form/body/footer structure, paired columns, approval note, shared 800px width and bundled Bootstrap scrolling and responsive column rules. This checks source structure, not rendered behavior.
- `git hash-object FrontEnd/assets/js/dashboard.js`: `8f44aec54db9355bb3b77834d179e8bd1fe1a251`, matching its pre-task working copy. `git diff --check`: PASS. A separate same-session second-pass source and diff review covered modal structure, request/label changes, pre-existing edit and dashboard changes, scope and stash; this is not independent QA.

**Not verified / next action:** Desktop and narrow-screen browser rendering, scroll and footer accessibility in an actual browser, native field validation, file selection, console behavior, and real API/database integration were not tested. ChatGPT and the human owner should review the local diff and verify the modal with synthetic data in a confirmed isolated environment before acceptance. No commit, push, merge or deployment was authorized.

## UI-PRODUCT-EDIT-001 - local source and synthetic verification, 2026-11-21

**Scope / environment:** Windows Home PC, `C:/xampp/htdocs/Api-e-commerceProj`, existing branch `fix/auth-ui-main-20261118`, HEAD `f29779743fae4b12484375e8327514371e0ad04f`. Pre-existing uncommitted UI-DASH-001 changes were preserved. No application API or database access.

- Node REPL `new vm.Script(...)`: PASS for final `product.js` and `dashboard.js` syntax.
- Node REPL VM execution of the actual modal-opening function, label helper and submit handler with synthetic product data and mocked jQuery, AJAX, FormData and alerts: PASS for field/category/brand population, current image assignment, all three mode labels, disabled Updating state, 422 failure and re-enabled correct label, retry, success messages, modal close and refresh callback. The captured request retained POST, product URL, `_method=PUT`, FormData and AJAX flags/auth header. No network request was sent.
- PHP CLI DOM/XPath checks: PASS for modal form/header/body/footer structure, paired Bootstrap columns, required fields, grouped image, status options, and bundled Bootstrap source rules for scrolling and responsive columns. A DOM comparison against `git show HEAD:FrontEnd/product.html` passed for form input/select/textarea IDs, names, types, values, required flags and select options. An initial PHP `-r` comparison failed due to command-line quoting; the corrected stdin script passed.
- Dashboard source Git object hash remained `8f44aec54db9355bb3b77834d179e8bd1fe1a251`, matching the pre-task working copy. Scoped modal-width and dashboard-chart source assertions passed. `git diff --check` passed; the complete diff received a separate same-session second-pass review, not independent QA.

**Not verified:** Browser rendering, narrow-screen overflow, fixed access to modal controls while scrolling, real image display/file selection, browser console, actual API integration and real product updates. The synthetic checks are not browser or database tests. Human acceptance and ChatGPT review remain pending.

## UI-DASH-001 - local source verification, 2026-11-21

**Scope / environment:** Approved local change on Windows Home PC, `C:/xampp/htdocs/Api-e-commerceProj`, branch `fix/auth-ui-main-20261118` at baseline `f29779743fae4b12484375e8327514371e0ad04f`. No runtime database or API target was established. These are source and mocked JavaScript checks, not browser tests.

**Owner-requested legend refinement:** Node REPL `new vm.Script(source, {filename: 'dashboard.js'})`: PASS. VM checks of actual `initCharts` and `loadMonthlyOrders` with mocked canvases, Chart and fetch: PASS for both roles, bottom legend and dataset label Number of Orders, blue bars, Y-axis title and integer zero-based scale, initial empty data, API URL/auth header and exact synthetic month/value updates. Executed the bundled Chart.js 4.5.1 default tooltip label callback using the configured dataset and two synthetic counts: PASS, returning Number of Orders with the corresponding count. PowerShell UTF-8 comparison against HEAD: PASS, source outside the monthly chart configuration, including the complete status chart and monthly loader, is unchanged. `git diff --check`: PASS; complete diff reviewed in a separate same-session pass. These checks do not render a chart or test browser hover. The earlier hidden-legend check below describes the configuration before this refinement.

- Node REPL `new vm.Script(src, {filename: 'dashboard.js'})`: PASS, the complete dashboard script parses. The `node` command was unavailable on PowerShell PATH, so the Node REPL was used.
- Node REPL VM execution of the actual `initCharts` and `loadMonthlyOrders` functions, with mocked Chart, canvas and fetch: PASS for both admin and seller canvas selection, vertical bar configuration, empty initial data, blue color, hidden legend, zero-based integer Y-axis, unchanged pie type, authenticated monthly URL/header, exact synthetic response labels/values and update, followed by an empty response and second update. This does not render Chart.js or contact the API.
- PowerShell UTF-8 text comparison against `git show HEAD:FrontEnd/assets/js/dashboard.js`: PASS, all source outside the monthly chart configuration is identical after line-ending normalization, including the complete status chart, loader, metrics and orders table. Source inspection confirms the backend returns `labels` and `data` from its role-specific monthly query.
- `git diff --check`: PASS; complete diff and changed-file scope reviewed in a separate same-session pass. This is not independent QA.

**Check preparation:** Two PowerShell comparisons initially failed due to inconsistent text decoding; the UTF-8-aware comparison passed. An attempted Node REPL subprocess comparison was blocked with `spawnSync git EPERM`; it made no changes. An initial runtime version query failed because `process` was unavailable in that REPL. These were verification harness issues, not demonstrated application failures.

**Not verified:** Seller/Admin browser rendering, legend and tooltip interaction, bar spacing on actual screens, browser console, actual API responses and chart refresh, existing metrics and order table runtime behavior. No browser, API, database, migration, seeder or production test was run. Human acceptance and ChatGPT review remain pending.

## Owner-reported UI checks and final commit preparation - 2026-11-20

**Provenance / owner-reported, not independently reproduced:** Office PC manual checks at http://localhost/e-commerce/FrontEnd/. Runtime revision, database target and isolation were not independently verified by Codex. Earlier customer functional tests are separate historical evidence, not newly executed regression tests for this task.

| Task | Owner-reported result | Evidence and limits |
|---|---|---|
| CART-UI-001 | PASS | cart.html showed You have 1 product in your cart.; one product entry, quantity 1, total PHP 650.00. Multiple-entry plural wording not browser-tested; earlier synthetic checks passed. |
| UI-ORDER-001 | PASS | Cancelled Order #22 showed Product Types 1, Total Quantity 3, product quantity 3 and unit price PHP 650.00. |
| UI-ORDER-003 | PASS | Order #22 showed Original Order Amount PHP 1,950.00, Order Status Cancelled and Payment Status Cancelled; amount matched 3 times PHP 650.00. |
| UI-CHECKOUT-001 | VISUAL PASS | GCash (Coming Soon) appeared greyed out/unselected; Cash on Delivery selected/available. No attempt to select GCash and no order placed. Disabled attribute confirmed separately in source by Codex. |
| UI-ORDER-002 | SOURCE-LEVEL PASS; BROWSER NOT RETESTED | Owner reviewed neutral confirmation wording and retained dynamic order ID markup. No new order placed; actual email delivery not verified. |
| UI-ORDER-004 | PASS | After refresh/reopening Order #22, Product Types replaced Line Items; count 1, quantity 3 and original amount PHP 1,950.00 retained. |

**Remaining untested:** Browser plural cart case, mobile/responsive layout, complete checkout flow after these changes, direct disabled-GCash interaction, updated confirmation page in browser and actual confirmation-email delivery. No comprehensive integration/regression pass is claimed.

**Final Codex checks:** `git fetch origin fix/auth-ui-main-20261118` succeeded; local baseline and remote matched 96beea6bcff0488044fe0aa622d947180bcca5b1 (no divergence). `node --check FrontEnd/assets/js/cart.js`, `node --check FrontEnd/assets/js/orderDetails.js` and `node --check FrontEnd/assets/js/orderConfirmation.js` passed during commit preparation and were repeated for final verification. Final source assertions, seven-file staged allowlist, staged syntax checks, full staged-diff review and `git diff --cached --check` passed before the authorized commit. No new browser/API/database tests by Codex. Same-session second-pass review is not independent QA. Initial unprivileged fetch in the previous preparation turn failed to write .git/FETCH_HEAD; authorized elevated retry succeeded.

## Five customer UI improvements - 2026-11-20

**Approval / verified in Git:** Owner explicitly approved local implementation of CART-UI-001, UI-ORDER-001, UI-ORDER-003, UI-CHECKOUT-001 and UI-ORDER-002. Existing branch fix/auth-ui-main-20261118, baseline 96beea6bcff0488044fe0aa622d947180bcca5b1. No commit/push/merge/deployment authorized. Pre-existing untracked .worktrees/ preserved.

**Executed locally:** Windows PowerShell, Node.js v24.15.0. `git status --short`, `git branch --show-current`, source inspection and `git diff -- FrontEnd` verified scope. PowerShell here-string JavaScript piped to `node` used only source files, Git objects and synthetic in-memory records:

- `vm.Script` syntax parsing: PASS for cart.js, orderDetails.js and unchanged orderConfirmation.js.
- Evaluated the actual cart message expression for 1, 2 and 5 entries: PASS. Empty-cart branch unchanged by diff review; empty-cart runtime not exercised.
- Executed populateOrderDetails from HEAD and the working copy in separate Node VM contexts with mocked jQuery and forbidden AJAX. Seven cases PASS: one line/three units, two sellers including a cancelled line, cancelled order, empty items, string quantity, cancelled seller-status override, and active order after cancelled. Checked line count, summed quantity, conditional amount label, cancelled badge, and equality of all previously rendered fields (including totals, status and product rows) to HEAD. HTML escape functions were replaced with String in both contexts because this harness has no DOM; escaping behavior was not tested. Multi-seller case exercises supplied items, not end-to-end seller selection or role filtering.
- Source assertions: PASS for disabled GCash, selected Cash on Delivery, Coming Soon label, neutral confirmation wording, preserved dynamic order ID target, and unique modal count/amount targets.
- `git diff --check`: PASS after frontend implementation; repeated after documentation. Separate same-session second-pass diff review checks scope, unchanged calculations/API handlers, status-based label reset, and preserved order ID. This is not independent QA.

**Preparation failures:** First VM run stopped because the mock did not implement DOM-based HTML escaping; second run stopped because its badge assertion expected title case while the existing badge uses uppercase CANCELLED. Corrected harness stubs and case-insensitive assertion; final seven-case run passed. These were harness errors, not demonstrated application failures.

**Not verified:** Browser rendering, mobile layout, console, local API integration and existing dummy-data UI workflows were not exercised. No known isolated runtime/database was established; no API requests, application bootstrap, database operations, dependency installation or external-service changes were performed. Cart/checkout/order listing/cancellation integration still requires owner acceptance. Existing BUG-AUTH-001 remains separate and unchanged.

**Status:** Historical baseline (2026-11-02), plus owner-reported manual authentication/registration evidence (2026-11-16), Customer Profile and Account Management evidence (2026-11-17), and profile-picture retests and responsive-layout manual regression results (2026-11-18). Codex has not independently reproduced the manual tests; no automated tests were executed for these documentation tasks.

## SYS-001 local integration - 2026-11-19

**Commit/push follow-up:** Owner authorized the six-file commit and push on the existing development branch. PHP syntax checks for controller/test and git diff --check were rerun successfully before staging. PHPUnit remains NOT RUN; cross-account authorization testing is incomplete. The owner-reported observed 404 is not conclusively attributable to a verified foreign-owned address and does not establish a passing ownership-denial test. No database operations were performed.

**Verified in Git/code:** Existing branch fix/auth-ui-main-20261118 at baseline 8406f6d5499c49cb9f7b65feb12fed62404f9dd5. Controller and new LocationAuthorizationTest.php match Draft PR #3 head f8358988e7aa45267a5e9125994c816e807dca17, normalizing line endings. Tests define owner success, foreign/missing ID denial, missing/invalid tokens, unchanged data on denial, validation, default isolation and POST/PUT coverage; these are not executed runtime passes.

**Newly executed by Codex:** Windows PowerShell; PHP CLI 8.4.8 at D:/php/php.exe. Commands from repository root:

- `php -l BackEnd/app/Http/Controllers/LocationController.php`: PASS, No syntax errors detected.
- `php -l BackEnd/tests/Feature/LocationAuthorizationTest.php`: PASS, No syntax errors detected.
- PowerShell here-string source assertion script piped to `node` (Node.js 24.15.0): PASS. Checks owner filters on read/update/delete, denial before update validation/default writes, explicit HTTP 400 update authentication responses, unchanged success response expressions and edit fields, both POST/PUT routes, exact PR test preservation and pre-bootstrap/pre-write guard ordering, and frontend diff limited to the two existing modal titles. Reads only source and Git objects; no application bootstrap or database access.
- `git diff --check`: PASS, no whitespace errors; Git printed a CRLF normalization warning for the controller.

An initial transfer assertion compared against the wrong PR parent and stopped before writing; initial test-file lint consequently reported Could not open input file. The corrected bounded transfer matched the reviewed PR head; both subsequent lints and source assertions passed. A documentation-edit script had a syntax error before writing and was replaced with a direct patch.

**Database-backed PHPUnit NOT RUN:** vendor/autoload.php exists, but an approved isolated connection has not been established or verified. Do not run this suite against the existing ecommerce database. No .env read/edit, Laravel bootstrap, API/browser test, database connection, migration, seeder or reset was performed. Earlier manual results below remain owner-reported and were not rerun.

**Preserved guard prerequisites:** Uncached configuration, this application path, testing environment, mysql default connection, explicit SYS001_TEST_DATABASE matching hanzgo_sys001_test_[a-z0-9_]+ and configured database, loopback IP host, username beginning hanzgo_sys001_test, no URL/socket/read-write overrides or prefix, array cache/session/mail and sync queue. These are checked before provider registration. Before fixture writes, the suite verifies the actual selected database, InnoDB users/locations tables and empty users/locations, then uses transaction rollback/disconnect. No automatic migrations or seeders. Owner-approved schema, external isolation verification and a restricted database account remain prerequisites; matching names alone do not establish isolation.

**Not verified:** Database execution, browser compatibility and live security behavior. Compatibility is inferred from preserved source contracts. Same-session second-pass review is not independent QA; ChatGPT review and human acceptance are pending.

## Historical source-level observations before SYS-001 integration
- The repository has PHPUnit test scaffolding, with `BackEnd/tests/Unit/ExampleTest.php` and `BackEnd/tests/Feature/ExampleTest.php` only in the inspected test folders.
- The example feature test expects `GET /` to return 200, while `BackEnd/routes/web.php` aborts with 404. This is an apparent mismatch **not an executed failure**.
- `BackEnd/phpunit.xml` has database test overrides commented out. **Do not run DB-dependent tests until isolation is proved.**
- A local Codex audit **reported** passing PHP syntax checks and Composer manifest validation, but could not run PHPUnit because `vendor/` was absent and reported a local `ext-sodium` platform issue. These results have not been reproduced by ChatGPT.
- No comprehensive authentication, authorization, cart, checkout, upload, email or push integration test suite was found in that audit.

## Required preflight before database tests
1. Confirm explicit owner approval for the test change and obtain a separate disposable MySQL database with synthetic users/data.
2. Show which `DB_*` connection is active for the test runner **without printing secrets**. Verify it cannot connect to production.
3. Run migrations only on that disposable database, if appropriate and separately approved.
4. Review the application's custom user and related table schemas; do not assume Laravel default factories apply.
5. After tests, document exact commands, environment, outputs and cleanup.

## Minimum first regression coverage (after approval)
- An authenticated owner can access and manage their own address.
- A different account cannot read, update or delete another account's address.
- Missing/invalid authentication is denied.
- Denied operations leave data unchanged.
- Normal accepted workflows continue to work.

Additional testing later: authentication and reset, inventory and checkout consistency, file uploads, API CORS, mail, FCM and release smoke checks.

## Evidence log
| Date | Source | Command/tests | Outcome |
|---|---|---|---|
| 2026-11-02 | ChatGPT repository inspection | Read selected committed source files | Source observations only; application tests **NOT RUN** |
| 2026-11-02 | Codex report shared by owner | PHP lint, Composer validation, platform check | Reported results only; see owner's local Codex report; PHPUnit **NOT RUN** |

Never treat a documented plan as proof of passing tests or deployment readiness.

## Manual authentication testing — 2026-11-16

**Provenance — reported by a prior audit:** Owner-executed local browser tests reviewed by ChatGPT through screenshots, transcribed from the owner's handoff. Codex has not independently reproduced these tests or inspected the original screenshots. No screenshots or sensitive account details are attached.

**Environment — owner-reported, not verified:** Office PC, Windows/XAMPP, Laravel 10.50.2, local MySQL database `ecommerce`; repository `pluyto3/Api-e-commerceProj`. **Application revision manually tested — owner-reported:** `feature/auth-ui-improvements` at `bec8f9a` (`bec8f9ad0ead14358e8ba837b1d2705a237f422c`). Codex verified that local branch/HEAD before the documentation transfer, but did not independently verify the revision active during each browser test. This application revision is not merged into the fetched `origin/main` at `e7a9010ac9c24312f3ba847be078715979123acc` (verified by Git ancestry check). This documentation PR does not merge the application branch.

These date-scoped IDs do not overlap existing IDs found in `docs/`. All observed outcomes below are **reported manual evidence**, not Codex-executed passes. Expected results describe the behavior being checked.

| Test ID | Test / expected result | Observed outcome | Unverified aspects |
|---|---|---|---|
| AUTH-MAN-20261116-01 | Customer registration succeeds with confirmation | Submitted; success popup displayed | Office PC registration HTTP status not supplied; failure messaging remains open |
| AUTH-MAN-20261116-02 | Verification email arrives | Delivered to Gmail through Resend | Provider logs and delivery reliability not independently checked |
| AUTH-MAN-20261116-03 | Verification link opens confirmation flow | Two-step verification page opened | HTTP status and link boundaries not supplied |
| AUTH-MAN-20261116-04 | Email confirmation succeeds | "Email Verified!" displayed | HTTP status and persisted state not independently checked |
| AUTH-MAN-20261116-05 | Verified login succeeds and shows authenticated Home | Login HTTP 200; Home displayed test account | Other roles and session security not covered |
| AUTH-MAN-20261116-06 | Logout succeeds and returns browser to signed-out state | Logout HTTP 200; success popup; Sign In after refresh | Server-side token invalidation not tested |
| AUTH-MAN-20261116-07 | Forgot Password accepts request and delivers email | API HTTP 200; reset email arrived through Resend | Negative cases and provider logs not checked |
| AUTH-MAN-20261116-08 | Valid password reset succeeds | Password Reset API HTTP 200 | Expiration and other token boundaries not covered |
| AUTH-MAN-20261116-09 | Old password fails after reset | Login rejected with HTTP 401 | Other sessions/tokens not checked |
| AUTH-MAN-20261116-10 | New password permits login | Login HTTP 200 | Broader session security not checked |
| AUTH-MAN-20261116-11 | Consumed reset link cannot be reused | "Invalid or expired reset token" displayed | HTTP status not supplied; expiration itself not established |
| AUTH-MAN-20261116-12 | Current password cannot be reused in reset | Password-history rejection message displayed | HTTP status not supplied |
| AUTH-MAN-20261116-13 | Original registration password cannot be reused | Password-history rejection message displayed | HTTP status not supplied; five-password boundary not established |
| AUTH-MAN-20261116-14 | Another reset with a fresh password succeeds | Reset succeeded in browser | Reset HTTP status not supplied |
| AUTH-MAN-20261116-15 | Latest password permits login | Login HTTP 200 | Other authentication/authorization cases remain open |

### BUG-AUTH-001 — Misleading registration success message

**CONFIRMED FROM PRIOR MANUAL EVIDENCE, NOT FIXED.** Earlier Home PC observation (reported by a prior audit): registration returned HTTP 201; the backend reported account creation but verification-email delivery failure; the frontend nevertheless displayed "Successfully Registered" and told the user to check email. This is separate from the successful Office PC delivery test.

**Verified in code at `bec8f9a`:** `BackEnd/app/Http/Controllers/AuthController.php`, `register()`, still returns 201 with an account-created/email-failure message when sending throws. `FrontEnd/assets/js/registration.js`, AJAX success callback, ignores that message and always displays fixed success/check-email text. No approved fix was established. No code was changed and the failure path was not rerun. Expected behavior: accurately communicate account creation and delivery failure with the resend action.

## Manual registration-validation testing — Home PC, 2026-11-16

**Provenance — reported manual evidence / reported by a prior audit:** The owner reports executing all seven cases below on the Home PC and reviewing browser screenshots with ChatGPT. Codex transcribed the supplied results, inspected relevant source, and did not rerun the cases or inspect the original screenshots. Every PASS below is an owner-reported manual result, not a Codex-executed or automated pass.

**Environment — owner-reported, not verified:** Home PC, Windows/XAMPP, local Laravel API and local MySQL database `ecommerce`; repository `pluyto3/Api-e-commerceProj`. The database was reported to be disposable, but isolation and active runtime configuration have not been independently verified. Database persistence was not independently inspected.

**Application revision tested — owner-reported:** `feature/auth-ui-improvements` at `bec8f9a` (`bec8f9ad0ead14358e8ba837b1d2705a237f422c`). Codex verified that local branch/HEAD at the start of documentation work, but not the revision active during each browser test. **Verified in Git/GitHub:** prior authentication documentation [PR #4](https://github.com/pluyto3/Api-e-commerceProj/pull/4) is merged into `main` at `59203f811727cf2b5a27800d3c1c6612e956bbe2`, the freshly fetched documentation baseline. The tested application revision is not an ancestor of that baseline; this update does not merge application changes.

| Test ID | Scenario | Expected result | Reported observed result |
|---|---|---|---|
| AUTH-REG-01 | Empty required fields | Browser blocks incomplete submission | PASS — browser blocked submission and focused Username |
| AUTH-REG-02 | Invalid email format | Browser displays an email-format warning | PASS — browser displayed email-format warning |
| AUTH-REG-03 | Password shorter than 8 characters | API rejects with HTTP 422 and minimum-length error | PASS — HTTP 422 and minimum-length message |
| AUTH-REG-04 | Password confirmation mismatch | API rejects with HTTP 422 and confirmation error | PASS — HTTP 422 and confirmation error |
| AUTH-REG-05 | Duplicate username | API rejects with HTTP 422 and username uniqueness error | PASS — HTTP 422 and username uniqueness error; isolated retest completed |
| AUTH-REG-06 | Duplicate email | API rejects with HTTP 422 and email uniqueness error | PASS — HTTP 422 and email uniqueness error |
| AUTH-REG-07 | Duplicate phone number | API rejects with HTTP 422 and phone-number uniqueness error | PASS — HTTP 422 and phone-number uniqueness error |

**Evidence boundaries:** AUTH-REG-01 and AUTH-REG-02 confirmed browser-side validation without a visible registration request; they do not establish backend required-field or email-format rejection. AUTH-REG-03 through AUTH-REG-07 showed backend HTTP 422 validation responses and relevant frontend messages according to the supplied report. The isolated username retest refers to that scenario only and does not verify database isolation. No automated tests were executed, no persistence check was independently performed, and full registration or authentication security coverage is not claimed. Screenshots and sensitive account values are excluded from this record.

**Verified in code at `bec8f9a` (source inspection only):**

- `FrontEnd/register.html` declares required form inputs and `type="email"` for the email input.
- `BackEnd/app/Http/Controllers/AuthController.php`, `register()`, declares required fields, email format, uniqueness for username/email/phone number, and `min:8|confirmed` for passwords; the validation-failure branch returns an `errors` object with HTTP 422.
- `FrontEnd/assets/js/registration.js` submits to `/api/register` and displays field errors for HTTP 422, including routing password-confirmation errors to the confirmation field. These source findings support the reported outcomes but do not independently verify runtime behavior or persistence.

**Proposed copy improvement — not a functional validation failure:** The duplicate-phone message contains a grammatical error, also verified in the registration source at `bec8f9a`: "This phone number is already been registered." Proposed wording: "This phone number is already registered." No copy or application fix is included; AUTH-REG-07 remains a reported PASS. BUG-AUTH-001 remains open and unchanged.

## Remaining authentication tests — not verified

- Backend required-field and email-format validation with browser checks bypassed; formats and boundaries beyond the seven reported cases. The reported browser checks do not close these server-side tests.
- Unverified account login rejection and invalid credentials.
- Resend verification negative cases.
- Server-side logout token invalidation.
- Reset token expiration after 60 minutes; invalid and replaced reset tokens.
- Five-password history boundary.
- Authorization and account ownership tests.
- Automated regression coverage.

**Next agent task after this documentation is merged:** Plan the remaining profile negative/security tests, then proceed to address-management testing, subject to approved requirements and test-environment safeguards. Confirm an explicitly isolated disposable local environment with synthetic records before runtime tests. Record sanitized expected/actual UI outcomes and HTTP statuses. Do not use the reported `ecommerce` database until its isolation and suitability are confirmed. This documentation request authorizes no runtime tests or fixes. Existing authorization work (including SYS-001), BUG-AUTH-001 and the remaining authentication-security tests stay open.

**Limits:** No PHPUnit, automated browser testing, full authentication security coverage or production verification is claimed. Codex executed no application tests, migrations, seeders or database-dependent tests for this handoff. The historical baseline above remains unchanged.

## Manual Customer Profile and Account Management testing — 2026-11-17

**Provenance — reported manual evidence / reported by a prior audit:** Owner-executed local browser tests reviewed by ChatGPT through screenshots, transcribed from the supplied handoff. Codex did not execute these tests or inspect the original screenshots. Every PASS below is a reported manual result, not an automated or Codex-executed pass.

**Environment — owner-reported, not verified:** Office PC, Windows/XAMPP, local Laravel API, local MySQL `ecommerce`; repository `pluyto3/Api-e-commerceProj`. Isolation and active runtime configuration were not independently verified. **Application revision tested — owner-reported:** `feature/auth-ui-improvements` at `bec8f9a` (`bec8f9ad0ead14358e8ba837b1d2705a237f422c`); the revision active during each browser test was not independently verified.

**Documentation baseline — verified in Git/GitHub:** [PR #5](https://github.com/pluyto3/Api-e-commerceProj/pull/5) is merged into `main` at `155c67a3b5b9f3f01d4b7ab986a7acc609e8ffd9`, matching freshly fetched `origin/main`. This update transfers evidence only and does not merge the tested application branch.

| Test ID | Scenario | Reported observed result |
|---|---|---|
| PROFILE-01 | Display customer profile | PASS — authenticated account-information request returned HTTP 200; account fields displayed |
| PROFILE-02 | Update full name | PASS — update HTTP 200; updated full name persisted after reload |
| PROFILE-03 | Duplicate username | PASS — HTTP 422 and correct field error; original username restored after reload |
| PROFILE-04 | Duplicate phone number | PASS — HTTP 422 and correct field error; original phone number restored after reload |
| PROFILE-05A | Incorrect current password | PASS — HTTP 422 and incorrect-current-password message |
| PROFILE-05B | Existing password after failed change | PASS — login HTTP 200 |
| PROFILE-05C | Successful password change | PASS — profile update HTTP 200 and success message |
| PROFILE-05D | Login using new password | PASS — login HTTP 200 |
| PROFILE-05E | Login using previous password | PASS — login HTTP 401 with "Wrong password." |
| PROFILE-06A | Upload JPG profile picture | PASS — "Profile Saved" message; image appeared and persisted after reload; navbar avatar updated |

**Evidence limitations:** The profile-picture upload HTTP status was not individually verified in the screenshots; none is assigned to PROFILE-06A. Database persistence is **inferred** from successful subsequent profile retrieval, not independently examined in MySQL. Reload observations do not constitute a direct database check. No screenshots, uploaded pictures, personal contact details, passwords, authentication tokens or secrets are included. Codex executed no manual application tests, PHPUnit, automated browser tests, migrations, seeders or database operations.

### Profile source-level observations — separate from manual results

**Verified in code at `bec8f9a` (source inspection only):**

- `FrontEnd/assets/js/account.js` loads account information, submits profile edits to `/api/account/profile`, displays HTTP 422 field errors, and reloads after successful updates. Its image-upload callback displays "Profile Saved"; this source branch does not establish the observed upload HTTP status.
- `BackEnd/app/Http/Controllers/AuthController.php`, `updateOwnAccount()`, validates username/phone uniqueness, checks the current password for password changes, and returns HTTP 422 for validation or incorrect-current-password errors. These source findings do not independently reproduce the manual results.
- **PROPOSED compatibility investigation — potential discrepancy:** `FrontEnd/account.html` advertises JPG, PNG and WEBP, while `updateImageAccount()` lists JPEG/JPG, PNG and GIF in backend image validation. A separate WEBP test is required; no WEBP failure was manually demonstrated.
- **PROPOSED authorization investigation:** Preserve the previously identified potential profile-read ownership concern in `getAccount_username()`. Ownership enforcement needs a separately approved review and isolated negative tests; this is not a confirmed exploit. No reproduction details or authorization fix are included.

### Remaining profile behavior — not verified

- WEBP compatibility and other image formats, invalid/oversized uploads and upload failure handling.
- Required fields, length/format boundaries and successful username/phone changes beyond the reported cases.
- Missing current password, password confirmation/minimum-length boundaries, password-history limits and session/token behavior after password changes.
- Missing/invalid authentication and account ownership across profile reads, edits and image uploads.
- Automated regression coverage and production behavior.

These are proposed coverage areas, not approved runtime tests or fixes. After documentation merge, plan the remaining profile negative/security cases and then address-management testing under approved requirements and disposable-environment safeguards. SYS-001, BUG-AUTH-001 and all outstanding authentication/security work remain open.

## November 18 profile-picture retests and responsive-layout regression - 2026-11-18

**Provenance - owner-observed manual evidence / reported by a prior audit:** The owner supplied local browser outcomes and screenshot-based observations reviewed by ChatGPT. Codex transcribed the supplied report; it did not inspect the original screenshots or rerun these tests. Every PASS in this section is a reported manual result, not an automated test result.

**Environment/revision - owner-reported, not verified:** Windows/XAMPP local Laravel API and dummy MySQL database named ecommerce. Application reference: fix/profile-image-validation at 45a5d60464a6004b8076993fcdfd48cf863c2fa8, containing IMP-PROFILE-002, IMP-PROFILE-003 and the mobile-width correction. The exact runtime revision for each case, effective server configuration and database target/isolation were not independently verified during this documentation phase. This documentation branch is based on origin/main at 47a16f78df40566007b1f2a8bcacb6dd48a35ccf; it does not bring the application changes or unrelated authentication commits into main.

### Profile-picture retests - reported manual outcomes

| Test ID | Scenario | Reported observed result and limits |
|---|---|---|
| PROFILE-07A-R1 | Unsupported TXT | PASS - blocked by frontend; no backend rejection is established by this case |
| PROFILE-07B-R1 | Empty file selection | PASS - empty selection blocked; does not establish rejection of a zero-byte uploaded file |
| PROFILE-07C-R1 | Invalid PNG content | PASS - HTTP 422; previous picture remained after refresh |
| PROFILE-07D-R1 | WEBP upload | PASS - HTTP 200; picture persisted |
| PROFILE-06A-R1 | JPG upload | PASS - HTTP 200; picture persisted |
| PROFILE-07E | Oversized PNG | PASS for frontend warning/blocking - 10 MB warning displayed; exact file size and backend size-limit enforcement not independently confirmed |
| No supplied ID | Small PNG upload | PASS - HTTP 200 |
| No supplied ID | 2.06 MB PNG upload and later similar-file retry | Initial HTTP 422 with an upload-error message; later similar-file retry succeeded. Original cause unresolved; exact later status not supplied |

**Upload limits and unresolved failure:** PHP CLI limits were reported as 40M; the effective API server limits were not independently verified. Do not attribute the initial 2.06 MB PNG failure to PHP limits, file corruption or another cause without evidence. A later successful similar-file retry does not explain the initial failure. Backend enforcement of the 10 MB size boundary remains unverified.

**Retest identity:** PROFILE-07C-R1 above concerns the owner's invalid-PNG manual test. The earlier Codex-proposed authenticated TXT API test was blocked at runtime-environment verification and sent zero HTTP requests; it supplies no HTTP 422 evidence. Do not conflate it with PROFILE-07A-R1 frontend blocking or the owner's invalid-PNG result.

### Responsive-layout regression - reported manual outcomes

| Test ID | Scenario | Reported observed result and limits |
|---|---|---|
| LAYOUT-01 | Desktop | PASS - visible layout |
| LAYOUT-02 | Narrow browser / docked DevTools | PASS - visible layout |
| LAYOUT-03 | Mobile 375px and 320px | PASS - visible layout |
| LAYOUT-04 | Password visibility controls | PASS - controls worked |
| LAYOUT-05 | Account update | PASS - update succeeded; full name persisted after refresh; no exact HTTP status assigned |
| LAYOUT-06 | Duplicate username | PASS - HTTP 422; original username persisted |
| LAYOUT-07 | Duplicate phone | PASS - HTTP 422; original phone persisted |
| LAYOUT-08 | Password confirmation mismatch | PASS for displayed mismatch error; absence of an API request not conclusively verified |
| LAYOUT-09 | Incorrect current password | PASS - HTTP 422; existing password subsequently authenticated successfully with HTTP 200 |
| LAYOUT-10 | JPG profile-picture upload | PASS - UI success; picture and navbar avatar persisted after refresh; exact upload HTTP status not independently visible |

Password placeholders and helper instructions were readable in the inspected views; the Profile Picture card was compact on desktop rather than stretched to match the Account Information form. These are screenshot-based visual observations, not automated viewport/overflow measurements or universal device coverage.

**Evidence boundaries:** Persistence is inferred from owner-observed refresh/retrieval behavior, not independently verified in the database. HTTP statuses are recorded only where supplied. PROFILE-06A-R1's HTTP 200 does not establish LAYOUT-10's upload status or retroactively assign a status to the November 17 PROFILE-06A case. No screenshots, account values, passwords, tokens or confidential responses are included. Codex executed no application tests, API requests, automated browser tests, PHPUnit, migrations, seeders or database operations in this documentation phase.

**Outstanding work:** Historical results and issues above remain unchanged. The WEBP and invalid-upload observations narrow earlier coverage gaps only for these local reported cases. Missing/invalid authentication, cross-account ownership on reads/edits/uploads, SYS-001, BUG-AUTH-001, outstanding authentication/security tests, backend size-boundary enforcement, the unresolved upload error, broader file/validation boundaries and automated regression coverage remain open. These reports do not establish production behavior or full security coverage. For this testing phase, the owner has designated the existing local MySQL `ecommerce` database as dummy/test-only and does not require another database. Future runtime testing must remain within approved scope, use synthetic records and the intended local API, and must not modify production data or unknown external services. This owner designation does not mean Codex independently verified runtime isolation or the effective API database target.
