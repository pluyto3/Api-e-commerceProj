# Hanz-Go testing and evidence

## Requirement 7 seller transaction sorting review checkpoint - 2027-01-02

**Requirement and source.** User-supplied original grading rubric: "The seller transaction is sorted. (10 points)". SELLER-TRANSACTION-SORT-001 was owner-approved. GitHub baseline `4ca624955a5d28e97c854139ae409b3ddd8da1db` on `fix/auth-ui-main-20261118`, remote comparison identical. Inspected source at this revision: the shared seller/admin management renderer (`renderOrders`) and CheckoutController `getAllOrders` use `/api/checkout/all`; backend scopes seller items/seller orders by seller ID and orders by creation timestamp descending, while API creation dates have day precision. Management already had status, date, and search filters, but no user-selectable sort for sellers. No changes are proposed to the backend or its authorization.

### IMPLEMENTED behavior and offline test coverage

- Native selector initially hidden/disabled, enabled for authenticated seller sales only. Default Newest First; alternative Oldest First, Amount: Low to High, Amount: High to Low.
- Reuses the prior creation-day comparison (never update timestamp), numerical checkout-ID tie break, missing dates last, newest-first ties for amounts, exact source-position tie break. Existing customer comparison behavior preserved. Seller cards are sorted only after existing owner/status/date/search filters; the original API/source ordering remains unchanged for administrators.
- The sort key is the already formatted displayed seller-card amount. Seller-only subtotal correction: a zero seller item total remains zero rather than using the entire checkout total (including other sellers). Cancelled original item amounts continue to be displayed. A missing group uses scoped seller-order subtotal if available; nonfinite totals show N/A and sort behind known amounts. No changed endpoints, status/quantity/purchase actions or data writes; no claim of complete seller authorization/security.
- Tests execute actual frontend code in a VM with synthetic API replies and mocked DOM and events, not a live browser. Foreign synthetic data deliberately injected to exercise existing frontend filtering; the scoped API response shape also tested. Modal dispatch tested with destination functions stubbed, not live details/state changes.

| Approved acceptance scenario | Offline result / limits |
|---|---|
| SELLER-SORT-01/02 – newest/oldest | PASS: date ordering rather than IDs or update times; invalid selection returns to newest; same-day/amount ties and missing dates covered. |
| SELLER-SORT-03/04 – amount sorting both directions | PASS: numeric visible per-seller amounts, including cancelled original amount; zero retained for a multi-seller checkout. |
| SELLER-SORT-05 – status | PASS: each of five status tabs, all-summary return, unchanged overall status counts. |
| SELLER-SORT-06/07 – search/date | PASS: product, customer, order ID, tracking, exact date, clearing filters. |
| SELLER-SORT-08 – combined filters | PASS: pending same-day shirt fixtures; both amount directions and a no-match result. |
| SELLER-SORT-09 – ownership/multi-seller | PASS in mock: two sellers, scoped and mixed payloads, each sees correct tested share; foreign product/card withheld. Real API authorization not retested. |
| SELLER-SORT-10 – empty results | PASS: empty source and no matching filters; no foreign sales. |
| SELLER-SORT-11 – no refetch/mutation | PASS: unchanged mock request log and serialized order list after sorting/filtering. |
| SELLER-SORT-12 – customer/admin regressions | PASS in mock: seller sort hidden/disabled for customer, admin, unknown and signed-out sessions; existing customer sorting suite and prior role/deep-link tests pass; admin keeps source order. |
| SELLER-SORT-13 – existing controls | PASS in mock: sorted View/Update buttons dispatch own order/seller/status; final card remains locked. The mock does not exercise live dialogs or save changes. |

**Execution:** ChatGPT created a fresh isolated Linux Git review workspace from exact GitHub source blobs and executed with Node v24.24.0. Commands at repository root:

```sh
node --check FrontEnd/assets/js/orderDetails.js
node --test FrontEnd/tests/seller-transaction-sort.test.cjs
node --test FrontEnd/tests/auth-regression.test.cjs FrontEnd/tests/profile-image-upload.test.cjs FrontEnd/tests/manage-accounts-name.test.cjs FrontEnd/tests/product-unavailable.test.cjs FrontEnd/tests/customer-transaction-sort.test.cjs FrontEnd/tests/seller-transaction-sort.test.cjs
node FrontEnd/tests/category-requests.test.cjs
git diff --check
```

**Linux review.** Syntax, 13/13 focused tests, 80/80 combined tests (0 failed and 0 skipped), the category-request script and Git whitespace checks passed. Development checks caught a helper naming regression and two test event-binding issues. All three were corrected before the final runs. The review workspace used offline tests only.

### Windows regression and local browser evidence - 2027-01-02

**TESTED on the owner's Windows/XAMPP development setup.** PowerShell output shows successful patch validation and application on the expected clean baseline. The commands above passed locally. The focused run passed 13/13 in 237.1661 ms. The combined run included those 13 seller tests and 67 existing tests, with 80 passed, 0 failed, 0 cancelled and 0 skipped in 458.6658 ms. The separate category-request script passed. Two cookie diagnostics appeared during the combined run without a test failure. The local Node version was not recorded.

**Pre-documentation Git state.** The owner reported branch `fix/auth-ui-main-20261118` at `4ca6249`. Before this documentation follow-up, `git diff --stat` showed four tracked files (+134/-13). The sole untracked path was `FrontEnd/tests/seller-transaction-sort.test.cjs`. The unstaged `git diff --check` passed for tracked changes. Include the new test in the staged whitespace check.

**Desktop observations.** Owner-supplied localhost screenshots support a PASS for the sampled behavior in all 13 scenarios below. The screenshots show the visible rows and selected controls at capture time. They do not establish every row, each intermediate action or server-side enforcement. No account names, order identifiers, tracking numbers, contact details or screenshots are included in this record.

| Scenario | Observed browser evidence |
|---|---|
| SELLER-SORT-01 | Newest First was the default. A November order preceded September orders, with descending IDs among the sampled same-day cards. |
| SELLER-SORT-02 | Oldest First showed earlier dates first. The second seller's cancelled list showed ascending IDs for a same-day tie. |
| SELLER-SORT-03 | Low-to-high sorting with date and product filters put two equal lower amounts before a higher cancelled amount. |
| SELLER-SORT-04 | High-to-low sorting placed the largest visible amount first, including retained amounts on cancelled cards. |
| SELLER-SORT-05 | All and the five individual status tabs retained the selected sort. The first seller's initial and final summary counts matched. |
| SELLER-SORT-06 | Product, customer and order-number searches retained sorting. A nonmatch showed an empty state and clearing the search restored cards. |
| SELLER-SORT-07 | Exact dates produced multiple matches, one match and no matches. Clearing the date restored the leading cards and retained the sort. |
| SELLER-SORT-08 | Combined status, product, date and amount settings returned the expected shipped and delivered cards, a nonmatch and an ascending three-card sample. |
| SELLER-SORT-09 | The second seller's search excluded a sampled first-seller order and returned an order of its own. A shared checkout showed different products and totals for the two sellers. |
| SELLER-SORT-10 | A status with zero matches retained the selected amount sort. Returning to All restored cards. |
| SELLER-SORT-11 | Across captured sort, tab and search changes, Fetch/XHR continued to show one order-list request. The final search-clear step was not captured in this sequence. In-memory immutability was tested offline. |
| SELLER-SORT-12 | Customer My Orders retained Newest First, descending amount sorting and the seller filter. The customer list request succeeded. Administrator management retained its summary and filters without a sort dropdown. Its management request succeeded. |
| SELLER-SORT-13 | View and Update Status matched the same shipped order by tracking reference. The update dialog identified the correct seller and order and offered Delivered as the next status. A delivered card sorted by descending amount showed View and a locked Final control in place of Update Status. |

**Evidence limits.** Tracking search, zero seller shares, malformed values, signed-out or unknown roles and all four customer sort modes were covered by offline tests. This browser run sampled two customer sort modes. The open dialogs obscured the sort selector. Source inspection confirms a disabled Final button and the seller's shipped-to-delivered transition. The screenshots do not demonstrate a submitted change. No direct authorization, database integrity, payment processing, notification delivery, mobile, keyboard, concurrency or production tests are claimed. These results do not assign a grading score.

## New Home PC Requirement 6 customer transaction sorting checkpoint - 2027-01-02

**Provenance and scope.** The owner authorized CUSTOMER-TRANSACTION-SORT-001, the scoped SELLER-PURCHASES-001 correction and the local synthetic setup/cleanup, and supplied screenshots and PowerShell/Tinker results from Dec 30–31, 2026 and Jan 2, 2027. ChatGPT reviewed GitHub `5d0afad` (branch `fix/auth-ui-main-20261118`), reconstructed the approved source patches and verified the focused offline tests; the owner executed the local browser/database steps. Frontend operated on the New Home PC Windows/XAMPP localhost with loopback Laravel API and development MySQL/MariaDB `ecommerce`; runtime versions were not re-measured for Requirement 6. No credentials, account names/contact details or raw screenshots are included. IMPLEMENTED and TESTED for the recorded scenarios, not independent live reproduction, an exhaustive system/security test, or an evaluation score.

### CUSTOMER-TRANSACTION-SORT-001 source and behavior

**Verified in reviewed source.** The customer-only accessible native dropdown starts hidden/disabled until the authenticated customer view is selected. Default is Newest First; the other modes are Oldest First, Amount: Low to High and Amount: High to Low. Sort creation day from API (`created_date`, creation/date fallbacks; never update date), with numeric checkout ID as deterministic same-day tie break; amount ties use newest first, exact ties preserve source position. Unknown dates/amounts sort after known values in their corresponding ordering. Sorting uses individual visible seller cards and their displayed numeric amounts, not whole multi-seller checkout totals; fully cancelled cards use their retained original amount. The selected sort remains when existing customer search, seller, status, date and URL payment/tracking filters are applied. It renders locally from fetched data without changing the data or issuing a new order-list request. No schema change, endpoint/payload change, seller/admin sorting or new purchasing privilege is introduced. The source patch initially left the pre-existing seller purchase-view behavior untouched; the independently approved follow-up below corrects it.

**Initial owner browser evidence using five marked synthetic checkouts (Dec 30–31):**

| Scenario | Observed result / limit |
|---|---|
| Default Newest First (creation days intentionally differ from insertion ID order) | PASS: 25, 27, 24, 26, 23. |
| Oldest First | PASS: 23, 26, 24, 27, 25. |
| Amount: Low to High | PASS: 26 (PHP 65 cancelled), 27 (195), 25 (650), 23 (1300), 24 (5000). |
| Amount: High to Low | PASS: 24, 23, 25, 27, 26, descending amounts. |
| Product search `Polo` with amount descending | PASS: 23 then 25. Pending and Completed with this search each showed the correct one card; Packed, Shipped, Cancelled showed no matching orders. |
| All five status tabs, search cleared | PASS: Pending 25, Packed 27, Shipped 24, Completed 23 (backend delivered), Cancelled 26. All restored the five-card list with selected amount sort. |
| Seller filter | PASS: one seller yielded 24, 23, 25 and the other yielded 27, 26, both retaining amount descending; clearing restored all five. |
| Exact date filter | PASS: Dec 25 -> 24; Dec 30 -> 25; Dec 22 -> no matching orders; clearing restored all five. |
| Combined filters | PASS: Polo + Pending + Dec 30 + matching seller -> 25; changing to other seller -> no matching orders; clearing filters restored all five in selected amount order. |
| Role-isolation checkpoint | Customer sort was not shown in seller/admin management. Seller My Purchases displayed Failed to load orders (pre-existing defect); corrected and separately retested below. |

Screenshots establish the displayed order and filter outcomes for this dataset. They do not prove every interaction or a real multi-seller checkout. Same-day ties, invalid fields, exact ID search and payment/tracking notification URL filters are covered by offline mocked tests, not separately demonstrated by live screenshots.

### SELLER-PURCHASES-001 correction and browser regression

**Verified in source.** The original `orderDetails.js` could enter seller My Purchases from visible switchers and URL parameters and call `GET /api/checkout/orders`. At baseline `5d0afad`, `CheckoutController::getUserOrders` and `getOrderDetails` have explicit role `user` checks returning 403 for other roles. Owner observed the seller error state and a retained Network log containing an `orders` 403 entry; the mixed historical log did not conclusively associate that entry with the failing seller request. The follow-up removes both seller switchers (including the now-redundant Customer Orders toggle), always uses seller Order Management and its existing `/api/checkout/all` path, ignores legacy purchase activation and prevents old purchase detail links from auto-opening a sale. Existing seller sales detail links/management, administrator management, and authenticated customer order-list/detail paths are retained. Signed-out/unknown roles cannot request the customer list in the corrected frontend. Backend authorization is unchanged; hiding the view is not a new server-side access control.

| Corrected test ID | Owner screenshot evidence | Result |
|---|---|---|
| SELLER-PURCHASES-001-A | Seller Order Management populated, summary counters, order card and View/Update Status visible, `all` HTTP 200. Initial evidence had historical logs; clean legacy-path confirmation below. | PASS (UI and observed management response). |
| SELLER-PURCHASES-001-B | Seller My Purchases switcher and customer sorting absent on management view. | PASS. |
| SELLER-PURCHASES-001-C | Seller navigated to legacy `orderDetails.html?view=purchases`; Order Management displayed rather than Failed to load orders. Fresh Network capture with Keep log off showed `all` HTTP 200 and no `orders` request among visible Fetch/XHR entries. | PASS within captured requests. |
| SELLER-PURCHASES-001-D1 | Customer default Newest First -> 25, 27, 24, 26, 23; `orders` HTTP 200. | PASS. |
| SELLER-PURCHASES-001-D2 | Oldest First -> 23, 26, 24, 27, 25. | PASS. |
| SELLER-PURCHASES-001-D3 | Amount ascending -> 26, 27, 25, 23, 24; cancelled card retains PHP 65. | PASS. |
| SELLER-PURCHASES-001-D4 | Amount descending -> 24, 23, 25, 27, 26. | PASS. |
| SELLER-PURCHASES-001-E | Administrator Order Management populated with summary counts and View/Update Status controls; no buyer sort or My Purchases, `all` HTTP 200; no `orders` request visible in fresh Fetch/XHR capture. | PASS within captured requests. |

Five primary groups A–E passed, with D comprising four passing customer sort subtests. D2–D4 show the same initial buyer `orders` request in the Network panel, no additional buyer-list fetch visible, and unchanged displayed statuses/amounts. The source and mock tests also verify client-side re-rendering. View/Update Status controls were observed, not invoked to make a real mutation; live seller sales-detail link and notification filters were not separately retested. Live API authorization attacks/denial and persistence are not established by screenshots.

### Offline regression and repository checks actually executed

The three source/test paths are `FrontEnd/assets/js/orderDetails.js`, `FrontEnd/orderDetails.html` and new `FrontEnd/tests/customer-transaction-sort.test.cjs`. Both patches were reviewed against the exact source baseline; sequential forward and reverse application checks and focused offline tests passed in a reconstructed workspace (not the owner's live working tree or database).

| Owner command / verification | Actual result |
|---|---|
| Initial sorting patch: `git apply --check`, `git apply`, `node --check FrontEnd/assets/js/orderDetails.js`, `node --test FrontEnd/tests/customer-transaction-sort.test.cjs`, `git diff --check` | PASS, 12 tests, 0 failed/skipped; 267.5776 ms. |
| Seller correction patch: same application and checks | PASS, 17 tests, 0 failed/skipped; 379.7515 ms. |
| Jan 2 `node --check FrontEnd/assets/js/orderDetails.js` and combined command below | PASS, 67 tests, 0 failed, 0 skipped, 349.7386 ms. |
| `node FrontEnd/tests/category-requests.test.cjs` | PASS: offline category request script and markup scenarios. |
| `git diff --check` | PASS; no output/errors reported. |
| `git branch --show-current`, `git log -1 --oneline`, `git status -sb`, `git diff --stat`, `git ls-files --others --exclude-standard`, `git fetch origin`, `git rev-list --left-right --count origin/fix/auth-ui-main-20261118...HEAD` | Jan 2 owner output: expected branch, HEAD and origin `5d0afad`; two tracked source modifications (151 insertions, 95 deletions), one untracked test (not included in tracked diff stat), divergence 0/0. |

Combined command (run from repo root, equivalent to the owner's multiline PowerShell invocation):

```powershell
node --test FrontEnd/tests/auth-regression.test.cjs FrontEnd/tests/profile-image-upload.test.cjs FrontEnd/tests/manage-accounts-name.test.cjs FrontEnd/tests/product-unavailable.test.cjs FrontEnd/tests/customer-transaction-sort.test.cjs
```

| Suite | Passed |
|---|---:|
| Authentication | 8/8 |
| Profile and image upload | 23/23 |
| Administrator account names | 8/8 |
| Product availability | 11/11 |
| Customer transaction sorting and role isolation | 17/17 |
| Total | 67/67 |

The 17 focused offline cases exercise actual frontend handlers/markup with synthetic DOM/AJAX mocks: accessible control initialization, dates vs IDs/updates, returning to newest, both numeric amount directions/cancelled amount, multiple seller cards, combined filters and status/date/ID search, notification payment/tracking URL filters, deterministic ties/missing or invalid inputs, seller/admin/unknown role isolation, seller management-only start and legacy URLs, legitimate seller sales deep links, customer/admin request routing, signed-out or unsupported roles and empty state/ownership. Two `No username found in cookie.` diagnostics came from simulated signed-out tests, not failures. These are not live server integration, actual payment/notification delivery, or backend security tests.

### Owner-approved synthetic customer transaction setup, audit and cleanup

**Local-only scope.** The approved fixture batch used a test customer with no existing checkouts in the known local `ecommerce` database. Direct query-builder inserts were deliberately synthetic rather than real customer checkout workflow; no cart purchase, inventory deduction, payment processing or email/notification delivery was demonstrated. Each checkout has one child item and one seller order. Insertion was deliberately nonchronological so ID-only sorts would not pass. Fully cancelled fixture stored a zero total with its original PHP 65 item subtotal, matching the displayed amount. Exact synthetic identity manifest (no account-specific or contact data):

| Checkout ID | Synthetic suffix (prefix R6LOCAL-20261230-) | Item ID | Seller order ID | Created day | Shipping status | Display amount (PHP) |
|---:|---|---:|---:|---|---|---:|
| 23 | 01 | 34 | 32 | 2026-12-21 | delivered | 1300 |
| 24 | 03 | 35 | 33 | 2026-12-25 | shipped | 5000 |
| 25 | 05 | 36 | 34 | 2026-12-30 | pending | 650 |
| 26 | 02 | 37 | 35 | 2026-12-23 | cancelled | 65 |
| 27 | 04 | 38 | 36 | 2026-12-27 | packed | 195 |

| Owner read-only / Tinker evidence | Result and scope |
|---|---|
| Pre-insertion audit and Dec 30 guarded local `php artisan tinker --execute="$code"` | Checked environment local, uncached config, loopback MySQL, actual ecommerce, FK checks on, InnoDB, no target-table triggers, exact customer/source product identities, counts and absence of old marker rows. Committed exactly five checkout, five item and five seller-order rows. |
| Cleanup preflight read-only audit | Same database; customer order IDs and synthetic marker IDs both 23–27; all recorded checkout/child IDs, status, totals, quantities and stock flags/date matched. Counts 27/38/36. Inbound FK references only checkout_items.checkout_id and checkout_seller_orders.checkout_id -> checkouts.checkout_id; no target-table triggers. Schema also showed support_tickets.order_id, which source shows is joined to checkouts without FK; legacy orders/order_items are separate and excluded. |
| Jan 2 guarded `php artisan tinker --execute="$code"` cleanup | Same target, FK checks, InnoDB and exact known dependencies; transaction locks and verifies customer, marker, parent/child rows, recorded fields, inventory and counts; requires zero linked support tickets and deletes exact children then parents, with postcondition checks before commit. Owner output: 5+5+5 = 15 deleted; 0 customer orders; 0 marker rows; 0 linked support tickets; stock_unchanged true; success commit message. |
| Jan 2 post-cleanup browser check | Authenticated test customer My Orders displayed No orders found. Sort dropdown (Newest First), search/status/seller/date filters remain visible; no synthetic cards; `orders` HTTP 200. PASS. |

| Table | Before fixture creation | After insertion and pre-cleanup | After cleanup |
|---|---:|---:|---:|
| checkouts | 22 | 27 | 22 |
| checkout_items | 33 | 38 | 33 |
| checkout_seller_orders | 31 | 36 | 31 |

The checked product IDs 1, 2 and 4 retained stock quantities 8, 42 and 7 respectively before/after insertion and before/after cleanup. Evidence establishes the targeted fixture removal, checked inventory and aggregate row counts, not complete identity preservation of every unrelated row, backup creation/restore, or broader database consistency testing. No inventory restoration was needed because these synthetic direct inserts did not deduct stock. No migrations, broad resets, auto-increment resets, accounts/products deletion or production changes were performed.

**Checkpoint limits and follow-up.** The two features are IMPLEMENTED locally and TESTED for these scoped offline and desktop scenarios. Documentation only modifies TESTING.md and HANDOFF.md; expected checkpoint contains exactly the three existing source/test paths plus these two docs. The owner verified the final combined regression and pre-documentation branch/HEAD/remote state on Jan 2; staged scope review and commit/push authorization remain pending. No merge, deployment or GitHub modification by ChatGPT. Preserve prior unresolved isolated backend/auth tests and mobile checks. Live status changes, cancellations, buy-again/purchases, notification payment/tracking and seller sales detail interactions, backend direct seller/admin denial, multi-seller/ties/invalid data outside mocks, keyboard/accessibility, responsive layout, concurrency and production operation remain unverified. Any new role capability or next rubric requirement is outside this bounded checkpoint and requires separate approval.

## New Home PC Requirement 5 product catalog checkpoint - 2026-12-30

**Provenance and scope.** The owner supplied local screenshots and PowerShell outputs dated Dec 27–30, 2026; ChatGPT reviewed the evidence and source at the last pushed checkpoint `f25976b` on `fix/auth-ui-main-20261118`. Owner confirmed the clean, synchronized local checkout before patch application on Dec 30. Tests were manual local customer-facing scenarios on the New Home PC (Windows/XAMPP, local frontend and loopback Laravel API); not independent live browser/database reproduction, not production, and not professor-awarded evaluation points. Earlier reported local runtime is Laravel 10.50.2 / PHP 8.3.38 / MariaDB 10.11.19; versions were not rerun during Requirement 5. No tokens, credentials, contact details or raw screenshots are included.

### Requirement 5 primary scenarios

| ID / feature | Owner-supplied evidence | Result and evidence limit |
|---|---|---|
| PRODUCT-001A — stock display | Green Nike Sneaker (public test product ID 1), price PHP 5,000, In Stock, 8 pieces available, default quantity 1, purchase buttons shown; read-only Tinker returned price 5000.0, stock 8, status active, approval approved. | PASS — displayed values matched the local database. |
| PRODUCT-001B — quantity limits | At quantity 8 the increase button appeared disabled; owner reported attempts to exceed 8 and manually entering 9 remained at 8. At 1 the decrease button appeared disabled; owner reported it could not decrease to 0. | PASS — tested frontend boundaries; minimum manual-input action not separately captured; backend stock enforcement not independently tested. |
| PRODUCT-001C — zero-stock handling | Approved zero-stock synthetic ID 27 excluded from exact-name Shop search (0 results). Direct visit initially rendered blank detail content with misleading In Stock and apparently active purchase/quantity controls; corrected browser screenshots and 404/200 API checks below. | Initial direct details UI FAIL; corrected selected scenario PASS. No live purchase attempt or bypass demonstrated. |
| PRODUCT-002 — pagination | Guarded fixture data yielded 21 eligible public products. Screenshot of Page 1 bottom showed pages 1/2 and disabled-looking Previous/enabled Next; Page 2 screenshot showed exactly one product, selected 2, enabled Previous and disabled-looking Next. Final two-product screenshot after cleanup showed no pagination. | PASS for observed two-page layout and one-item final page. Entire 20-card count and specific Previous/page-number navigation actions were not fully captured. |
| PRODUCT-003 — keyword search | Search for Nike returned 1 product, Green Nike Sneaker; exact zero-stock fixture name returned 0. | PASS for recorded matching and no-visible-match cases. Clear/live-input timing and broader text/category/description cases not exhaustively tested. |
| PRODUCT-004 — price range | Bounds 600–4999 showed only the PHP 650 polo shirt and excluded PHP 5,000 sneaker. | PASS for observed filter; inclusive equal-boundary, invalid/reversed/negative/empty bounds not specifically tested. |
| PRODUCT-005A — price ascending | Price Low highlighted; PHP 650 then PHP 5,000. | PASS for tested dataset. |
| PRODUCT-005B — price descending | Price High highlighted; PHP 5,000 then PHP 650. | PASS for tested dataset. |

Additional screenshot: Shoes category plus Nike brand selected, returning only Green Nike Sneaker. Initial network list displayed HTTP 200 for public product, category and brand requests. Shop card titles were partially clipped in some earlier screenshots (including a sorted card and a fixture card); persistence and precise cause were not verified. This is separate from the direct-details fix. Final cleanup screenshot showed both product names fully visible.

**Summary:** Eight primary scenarios passed within the stated limits following the frontend correction. This is not exhaustive coverage, end-to-end purchase enforcement, or a 10-point/100-point grading claim. Do not infer uncaptured interactions.

### PRODUCT-001C-R1 source and regression

**Verified in code.** At the baseline, `ProductController::getProduct_id` applies public visibility (approved, active, positive stock, eligible category and brand) and returns 404 when no eligible product matches. `single-product.html` originally exposed In Stock text and enabled controls before loading, and the AJAX error path in `single-product.js` only logged the error. Existing purchase handlers checked availability but the screen was misleading. The approved patch only changes `FrontEnd/single-product.html`, `FrontEnd/assets/js/single-product.js`, and adds `FrontEnd/tests/product-unavailable.test.cjs`. It introduces a loading/status view, initially hidden product content and disabled controls, strict positive decimal URL IDs, public product-response identity and required field checks, a 15-second request timeout, a distinct unavailable vs load-error message, and a Back to Shop link. A valid available response reveals the existing product card and enables the usual controls; zero-stock/inactive/pending successful mock responses keep purchase controls disabled. The public API shape, purchase endpoint/payloads, backend and database schema are unchanged. Older malformed/incomplete responses that lack the required status/approval fields are deliberately rejected rather than treated as purchasable.

| Verification actually executed | Result |
|---|---|
| ChatGPT review: source blobs matched GitHub `f25976b`; source/review patch forward/reverse application checks and `git diff --check`. | PASS; reconstructed review only, not the owner's PC. |
| `node --check FrontEnd/assets/js/single-product.js` | PASS in review and owner PC. |
| `node --test FrontEnd/tests/product-unavailable.test.cjs` | 11/11 PASS in review and on New Home PC; owner 0 failed, 0 skipped, duration 308.9373 ms. |
| Owner `git apply --check`, then `git apply` of PRODUCT-001C-R1 review patch; `git diff --check`; `git status -sb` | PASS; only expected two modified source files and one untracked test, no commit. |
| PRODUCT-001C-R1A — direct public details at `single-product.html?id=27` before fixture cleanup | Desktop screenshot: Product Unavailable, clear message and Back to Shop displayed; erroneous stock text, product details, quantity and purchases not displayed. |
| PRODUCT-001C-R1B — direct public details at `single-product.html?id=1` | Desktop screenshot: product name/image, price PHP 5,000, eight pieces, quantity 1 and usual purchase buttons displayed normally. |
| `curl.exe -s -o NUL -w "%{http_code}\n" "http://127.0.0.1:8000/api/products/27?scope=public"` | Owner output: 404 (before cleanup, zero-stock fixture existed). |
| `curl.exe -s -o NUL -w "%{http_code}\n" "http://127.0.0.1:8000/api/products/1?scope=public"` | Owner output: 200. |

The 11 offline tests execute the actual JavaScript handlers with DOM/AJAX mocks: initial markup and pending-request disabled controls, 404, transport/timeout and server errors, invalid/missing IDs, malformed/mismatched success payloads, valid product/quantity regression and supported response wrappers/aliases, zero/inactive/pending mock success, existing Add to Cart/Buy Now requests and seller-own-product restriction. These are not live purchases or API/security integration tests. Chromium failed to launch in the isolated review workspace because the browser executable was missing. The real Back to Shop click result, live timeout/network failure, mobile/responsive/a11y checks and actual cart/checkout submissions were not explicitly captured. HTTP statuses above come from separate owner-operated read-only curl requests, not from the screenshots.

### Owner-approved temporary fixture setup and cleanup

**Local-only scope.** The owner authorized adding/removing a bounded synthetic product fixture batch for manual browser verification in the known New Home PC development `ecommerce` database. No production operations, migration, seeder run, shared image upload/delete, or automated database test suite were authorized or executed. The prior isolated backend suite remains deferred. The fixture scripts were run by the owner, not by ChatGPT. Direct assignment of fixture approval fields is not evidence of normal seller/admin approval workflow.

| Owner PowerShell / Tinker evidence | Result |
|---|---|
| Read-only query: `DB::table('products')->where('stock_quantity', 0)->where('approval_status', 'approved')->get(...)` | Empty before fixture setup; no approved zero-stock product was available. |
| Dec 27 guarded `php artisan tinker --execute="$code"` fixture insertion | Verified local environment, loopback MySQL 127.0.0.1:3306, actual ecommerce, uncached config/no connection overrides, InnoDB products table, existing approved/active base and two eligible products. Transaction returned 20 created, 19 in stock, zero-stock fixture ID 27, IDs 8–27, expected visible count 21. |
| Dec 30 read-only Tinker count for prefix `R5LOCAL-20261227-%` and selected ID 27 fields | Count 20; ID 27, name `R5LOCAL-20261227-20`, quantity 0, status out_of_stock, approval approved. |
| Cleanup preflight: actual DB identity; `information_schema.COLUMNS` joined to base tables; count product_id references in 8–27; `information_schema.KEY_COLUMN_USAGE` | Database ecommerce; four tables `add_to_cart`, `checkout_items`, `order_items`, `product_edit_requests`, zero references each, four FK references with product_id. |
| Dec 30 guarded cleanup `php artisan tinker --execute="$code"` | Same intended local target, FK checks on, exact expected FK scope and all five involved tables InnoDB; transaction locked fixture rows, verified all 20 identities, prices, descriptions, stock/status, approval and empty images, and checked dependent rows. Owner output after transaction: 20 temporary products deleted; remaining fixture count 0; total products before 24; after 4. |
| Final Shop screenshot after cleanup | Two original public products, polo shirt PHP 650 and sneaker PHP 5,000; no temporary cards or pagination. |

Fixture names used prefix `R5LOCAL-20261227-` plus 01–20; the 19 in-stock fixtures had quantity 10 and active status; the last had quantity 0 and out_of_stock status. All approved; prices PHP 200–2100; description marked the local Requirement 5 fixture; empty images used the existing fallback, and the base public product supplied existing category/brand/seller references. Cleanup targeted only the recorded IDs plus fixture prefix after verifying each locked row and no dependent records; no broad reset, deletion of existing images, or identity-counter reset was requested. Aggregate counts and final screenshot establish the recorded fixture cleanup, not a complete before/after identity audit of unrelated records.

**Checkpoint limits and follow-up.** Local HEAD `f25976b` and three frontend/test paths are owner reported; this document and HANDOFF.md are a documentation-only addition, with no Git commit/push yet in the evidence. On December 30, 2026, the owner confirmed the expected branch, HEAD f25976b, five intended paths, and remote divergence of 0/0. Final combined offline regression: 50 passed, 0 failed, 0 skipped, duration 381.628 ms. Authentication: 8/8; profile and image: 23/23; admin accounts: 8/8; product availability: 11/11. Category-request scenarios and git diff --check also passed. Staged scope review remains pending. Preserve older isolated authentication tests and other previously noted pending cases. The next proposed rubric work is Requirement 6 (customer transaction sorting), subject to reviewing the current implementation and acceptance scenarios. No production deployment or merge.

## New Home PC structured names and admin UI checkpoint - 2026-12-27

**Provenance and scope.** ChatGPT reviewed the owner-supplied local PowerShell outputs and browser screenshots for PROFILE-NAME-002 and ADMIN-ACCOUNT-UI-001. These observations include owner-reported test actions and read-only database results, not independently reproduced live tests. The owner accepted the admin desktop design and authorized moving to documentation/Git review. Branch/revision at the prior source review: `fix/auth-ui-main-20261118` / `9275a05` (current checkout still to be verified before commit). The environment was the New Home PC Windows/XAMPP development installation, standalone PHP 8.3.38, Laravel 10.50.2, local MariaDB 10.11.19 (versions reported in earlier setup and preflight). No HTTP status codes were captured for these new browser scenarios. Private contact details, credentials, tokens, verification links and account-specific values are omitted from this record.

### PROFILE-NAME-002 targeted migration

| Evidence | Result / limit |
|---|---|
| `php artisan tinker --execute="dump(config('app.env'), config('database.connections.mysql.host'), DB::select('SELECT DATABASE() AS database_name'));"` | Owner output: `local`, `127.0.0.1`, actual `ecommerce`. |
| `php artisan migrate:status` (before migration) | 49 migrations Ran; only the new name-component migration Pending. |
| `php artisan migrate --env=local --database=mysql --path=database/migrations/2026_12_26_000001_add_name_components_to_users_table.php --no-interaction` | Owner output: INFO Running migrations; specified migration DONE, 35 ms. |
| `php artisan tinker --execute="dump(Schema::hasColumn('users', 'first_name'), Schema::hasColumn('users', 'middle_name'), Schema::hasColumn('users', 'last_name'), Schema::hasColumn('users', 'fullname'));"` | Four `true` results; new components and original combined column exist. |
| Backup and isolation decision | Owner reported an existing backup and elected to proceed directly with the known local development database. Earlier search found only a Dec 22 export; fresh backup, restore verification and isolated test migration were not completed. |
| Post-migration limits | Migration ledger batch, aggregate user/table counts and preservation of every record were not verified after execution. No automatic backfill is present in the reviewed migration source. |

### PROFILE-NAME-002 manual local scenarios

| Case | Result | Owner evidence / limitation |
|---|---|---|
| T01 | PASS | Legacy account initially suggested last-word split. Owner corrected and confirmed components; post-update profile showed separate first, middle and last names and no Confirm Name checkbox. Read-only Tinker showed exact components and consistent combined full name. |
| T02 | PASS | Optional middle name cleared; refreshed profile showed an empty field and Tinker returned NULL, with first/last retained and no extra space in `fullname`. |
| T03-A | PASS (browser validation) | Blank first name displayed “Please enter a first name.” with invalid field styling. Backend-specific rejection was not independently tested. |
| T03-B | PASS (browser validation) | Blank last name displayed “Please enter a last name.” with invalid field styling. Backend-specific rejection was not independently tested. |
| T04 | PASS (name check; owner-reported sequence) | Tinker showed unchanged first, null middle, last and combined name. No screenshot/status or database comparison for the phone update itself or restoration was supplied. |
| T05 | PASS (registration/storage/profile) | Successful registration modal; Tinker showed compound first and surname, middle and matching combined name. Subsequent profile screenshot showed exact components with no Confirm Name checkbox. Email delivery, verification link response and verification timestamp/status were not captured here. |
| T06 | PASS | Admin Add form and accounts table screenshots; new customer created without middle name. Tinker showed NULL middle and correct compound first/surname/combined value. |
| T07 | PASS | Tinker showed saved middle name and matching combined name after admin edit; reopened Edit Account screenshot showed all three values correctly and Customer role. |

All eight planned scenarios were recorded as passed within the explicitly stated evidence limits. For T01, T02, T04 and T07 the owner used read-only Tinker queries selecting only `first_name`, `middle_name`, `last_name`, `fullname` for the relevant test user ID. T05/T06 used equivalent username-filtered queries after creation. Unlike the offline mocks, the supplied outputs show observed test-record persistence, but do not establish general authorization, concurrency or integrity of every row. No precise HTTP status is assigned to these outcomes.

### ADMIN-ACCOUNT-UI-001 front-end refinement

**Verified in source / review workspace.** A separate follow-up patch based on the reviewed PROFILE-NAME-002 state adds the scoped admin-modal stylesheet, restructures only Add/Edit markup, retains names, IDs, form constraints and legacy confirmation, and reuses the shared password visibility script. A small admin handler re-masks revealed passwords when the Add modal closes. The existing Admin create/update handlers and API payload logic were otherwise unchanged. ChatGPT's isolated review verified clean patch application, HTML control/constraint/label/error associations, `node --check FrontEnd/assets/js/manageAcc.js`, `node --test FrontEnd/tests/manage-accounts-name.test.cjs` (8 passed, 0 failed), and `git diff --check`. The headless Chromium attempt could not launch a usable executable; no automated visual measurements for the new admin UI were produced.

**Owner-supplied Windows PowerShell evidence after applying the patch:**

| Command / review | Result |
|---|---|
| `git apply --check "$patch"` | No output, successful preflight reported by owner. |
| `git apply "$patch"` | No error output reported; owner supplied subsequent tests and rendered forms. |
| `git diff --check` | No output. |
| `node --test FrontEnd/tests/manage-accounts-name.test.cjs` | 8 tests, 8 passed, 0 failed, 0 skipped, 137.3355 ms. |
| Desktop Add/Edit screenshots | PASS for displayed layout: account grid, three name fields, password controls in Add only, visible footer actions, legacy confirmation in Edit. Owner explicitly accepted retaining this design. |

The eight admin offline tests consist of the six earlier behavior scenarios and two new UI-focused tests (scoped layout/control preservation and re-masking on close). They are mock/markup checks, not eight real API calls. The earlier 37-test Phase 2 report below applies to its earlier revision. On December 27, 2026, the owner supplied a final complete offline rerun after the UI refinement: 39 passed, 0 failed, 0 skipped, duration 399.0865 ms. Authentication: 8/8; profile and image: 23/23; admin accounts: 8/8. Category-request scenarios and git diff --check also passed. Do not add the desktop screenshot observations to the count of automated tests.

**Pending after acceptance.** UI-01: manually toggle both passwords independently and verify masking when closed/reopened; UI-02: perform a real create/edit submission after the UI refinement; UI-03: verify both dialogs at 390px and short-height viewports, vertical scrolling, reachable buttons and no horizontal overflow. Long validation messages and keyboard/focus/autofill/assistive-technology behavior also remain unverified. Prior successful Admin create/edit browser evidence applies to the pre-refinement form. The 17 isolated database-dependent backend tests prepared in Phase 2, isolated migration/backup restoration, direct API validation/authorization, actual concurrent edit behavior and other affected integration paths remain pending. Do not execute the suite against the owner’s existing `ecommerce` data.

**Documentation-only preparation.** This entry and the corresponding handoff are additions to the reviewed Phase 2 documentation. The application tests and database operations above are historical evidence and were not repeated by this documentation task. The local commit, push, final branch/diff verification, and any merge or deployment remain unverified. No screenshot, backup, token, credential, email address, phone number or private record should be committed. Earlier evidence and findings below retain their scope.

## PROFILE-NAME-002 Phase 2 offline checks

**Verified locally, 2026-12-26.** Codex checked the owner-approved Option 2 source on `fix/auth-ui-main-20261118` at `9275a05` in Windows PowerShell 5.1, PHP 8.3.38 and Node v24.24.0. The [17 changed paths](HANDOFF.md#phase-2-changed-paths) include the uncommitted PROFILE-NAME-001 work. The migration file is pending and was linted only.

### Phase 2 commands and results

Commands ran from the repository root. The following final checks exited 0.

| Command | Result |
|---|---|
| `php -l BackEnd/app/Models/User.php` | PASS |
| `php -l BackEnd/app/Services/AccountName.php` | PASS |
| `php -l BackEnd/app/Http/Controllers/AuthController.php` | PASS |
| `php -l BackEnd/database/migrations/2026_12_26_000001_add_name_components_to_users_table.php` | PASS |
| `php -l BackEnd/database/seeders/DatabaseSeeder.php` | PASS |
| `php -l BackEnd/tests/Feature/AuthenticationRegressionTest.php` | PASS, syntax only |
| `node --check FrontEnd/assets/js/account.js` | PASS |
| `node --check FrontEnd/assets/js/registration.js` | PASS |
| `node --check FrontEnd/assets/js/manageAcc.js` | PASS |
| `node --check FrontEnd/assets/js/password-toggle.js` | PASS |
| `node --check FrontEnd/assets/js/resetPasswrd.js` | PASS |
| `node --check FrontEnd/assets/js/category-requests.js` | PASS |
| `node --check FrontEnd/tests/auth-regression.test.cjs` | PASS |
| `node --check FrontEnd/tests/profile-image-upload.test.cjs` | PASS |
| `node --check FrontEnd/tests/manage-accounts-name.test.cjs` | PASS |
| `node --check FrontEnd/tests/category-requests.test.cjs` | PASS |
| `node --test FrontEnd/tests/auth-regression.test.cjs FrontEnd/tests/profile-image-upload.test.cjs FrontEnd/tests/manage-accounts-name.test.cjs` | 37 passed, 0 failed, 0 skipped (8 auth, 23 profile/picture, 6 admin) |
| `node FrontEnd/tests/category-requests.test.cjs` | PASS, offline category request script and markup scenarios |
| `php -d display_errors=0 -d log_errors=0` with a synthetic script on stdin | 31 name service and model serialization checks passed |
| `node --check <temporary-directory>\layout.cjs` and `node <temporary-directory>\layout.cjs` | PASS, 15 browser combinations |
| `git diff --check` | PASS, no output |

**Git and scope checks.** `git diff --stat` covers 14 tracked modifications. `git status -sb` also lists the three new files. `git log -1 --oneline` returned `9275a05` and `git stash list` was empty. A separate `node -` check verified all 17 paths against the handoff, whitespace in new files, the empty index diff, preservation of all prior handoff and testing entries, and changes confined to the six intended controller methods. The temporary browser fixture and profile were removed.

**Frontend coverage.** The offline suites exercise the actual scripts with DOM and request doubles. They check trimmed component payloads, optional middle, Unicode limits, error links, legacy suggestions, confirmation, undo, single-word accounts, authoritative responses, role-only edits, multipart omission and clearing, delayed admin responses, the single listing column, verification feedback, password controls and picture uploads. The profile order and absence of the removed explanation are asserted.

**PHP coverage.** The stdin fixture loaded Composer classes and unsaved synthetic users without booting Laravel or connecting to a database. It checked component composition, punctuation, internal spaces, Unicode and invalid encoding, 255/256 boundaries, null/empty/omitted middle names, matching and stale legacy aliases, partial requests, conflicts, 422 error keys and hidden/explicit serialization. These checks do not exercise HTTP routing, authorization or persistence.

**Browser coverage.** A temporary fixture ran Chrome 159.0.8154.113 outside the Windows process sandbox with a separate profile, blocked host resolution and background networking disabled. Local form markup, styles, jQuery and handlers used synthetic cookies and mocked AJAX. Registration, profile and both admin forms passed at 320, 375, 600, 768 and 1440px. Checks included field fit, error associations, legacy confirmation, native multipart submissions, response reloads, omission after browser single-line input normalization and profile password toggles. The existing 4px profile button overhang at 320 and 375px remained inside the viewport. Admin form handlers ran without unrelated dashboard initialization.

**Review findings.** The same-session second pass checked the four writers, locked comparisons before password changes, exact session checks for component access, default serialization, unchanged seller lookups and seeder behavior. Form snapshots use the actual input values to avoid treating browser normalization as an edit. The new fields remain hidden on other-account username lookups. Existing authorization for the older lookup response was not broadened. Concurrent structured edits can still supersede each other.

**Not executed.** No migration, seeder, database-dependent PHPUnit, live API, actual delivery, upload persistence or deployment ran. The prepared feature suite requires its separately authorized isolated database with the new columns and empty transactional tables. It covers registration and confirmation round trips, role and serialization boundaries, stale combined values, failed name/password changes and history protection. Verify actual concurrent writers, migration preservation, checkout recipients, historical orders, contact and address integration in an approved environment. Full-page accessibility, autofill and owner acceptance remain pending. Dropping the columns during rollback would discard confirmed boundaries.

## PROFILE-NAME-001 refinement checks - 2026-12-26

**Verified in code.** The markup test now checks that the first five profile controls are Username, First Name, Middle Name (optional), Last Name and Phone Number in that order. It rejects the old explanation and `profileNameHelp` references and checks the field-specific and shared error associations. Before the HTML change, the new order assertion failed as expected (19 passed, 1 failed).

**Verified locally.** On `fix/auth-ui-main-20261118` at `9275a05`, Codex reran every command in the [December 25 offline regression table](#executed-offline-regressions) using Windows PowerShell 5.1 and Node v24.24.0. All exited 0 after the refinement. All eight `node --check` commands passed. Authentication passed 7/7 and profile and picture tests passed 20/20 with no skips. The category-request script reported PASS. `git diff --check` produced no output, including after the documentation updates.

**Responsive checks.** A temporary `node layout.cjs` fixture ran Chrome 159.0.8154.113 with `--headless --virtual-time-budget=2500 --dump-dom`, a separate profile, blocked host resolution and synthetic cookies and AJAX. Chrome's GPU process failed in the Windows sandbox. The offline rerun outside that sandbox compared the profile panel at HEAD, before refinement and after refinement. It used local Bootstrap and profile styles, with jQuery and the existing `account.js` for interactions.

An initial check assumed the form would always get shorter. A second comparison used the old single-column row order. After correcting both fixture assumptions, the measured row heights, field order, grid widths and 16px gaps passed at 320, 375, 600, 768 and 1440px. At 768px, Phone Number and Role each occupy a separate row, adding 25px overall. The form was shorter at the other widths. The existing Update Account button extends 4px past the grid at 320 and 375px and stays within the viewport in all three versions.

At every width, the name controls and a long simulated 422 error fit the grid. The browser checks passed for a phone-only edit preserving the saved name, required first and last names after editing, the combined `fullname` payload, the 255/256 limit, error clearing and the three password toggles.

**Not verified.** Full-page visual acceptance, assistive technology and live integrations remain untested. No real API or database was used.

## PROFILE-NAME-001 offline profile checks - 2026-12-25

**Verified locally.** Codex tested the uncommitted Option 1 changes on `fix/auth-ui-main-20261118` at `9275a05` in Windows PowerShell 5.1 with Node v24.24.0. All records and responses were synthetic.

**Verified in code.** The profile uses the existing responsive grid and registration's name validation rules. It suggests the final word as Last Name and the preceding words as First Name. A single word stays in First Name. Middle Name starts empty. The form compares all three values with this suggestion at submit time. Unchanged or restored values send the original `fullname` exactly, including whitespace. This avoids unconditional HTML requirements that would block unrelated edits. For changes, the handler trims each component, requires first and last names, joins nonempty parts with one space and checks the combined length in Unicode code points. The only name key in the JSON for `PUT /api/account/profile` is still `fullname`.

### Executed offline regressions

| Command | Result |
|---|---|
| `node --check FrontEnd/assets/js/account.js` | PASS |
| `node --check FrontEnd/assets/js/category-requests.js` | PASS |
| `node --check FrontEnd/assets/js/registration.js` | PASS |
| `node --check FrontEnd/assets/js/password-toggle.js` | PASS |
| `node --check FrontEnd/assets/js/resetPasswrd.js` | PASS |
| `node --check FrontEnd/tests/auth-regression.test.cjs` | PASS |
| `node --check FrontEnd/tests/profile-image-upload.test.cjs` | PASS |
| `node --check FrontEnd/tests/category-requests.test.cjs` | PASS |
| `node --test FrontEnd/tests/auth-regression.test.cjs` | 7 passed, 0 failed, 0 skipped |
| `node FrontEnd/tests/profile-image-upload.test.cjs` | 20 passed, 0 failed, 0 skipped |
| `node FrontEnd/tests/category-requests.test.cjs` | `PASS: offline category request script and markup scenarios` |
| `git diff --check` | PASS, including documentation |

All commands above exited 0. The syntax and diff checks produced no output. The profile suite exercises the actual load and submit handlers with DOM and AJAX mocks. Cases cover single-word and ambiguous names, whitespace, edit reversal, optional middle names, blank required parts, compound names, punctuation, supplementary Unicode, 255/256 boundaries including separators, exact request keys, and shared HTTP 422 feedback and retry. It also checks username and phone validation, read-only email and disabled role markup, password checks and history rejection feedback, and picture uploads independent of name validity.

### Offline browser comparison

**Verified locally.** A temporary PowerShell and Node fixture (`node -` with a temporary directory argument) launched Chrome 159.0.8154.113 with `--headless --virtual-time-budget=2500 --dump-dom`, a fresh profile, background networking disabled and host resolution blocked. It embedded the local account markup, Bootstrap and profile styles, jQuery and `account.js`, replacing cookies and AJAX with synthetic data and omitting other scripts and external resources. Native form submission allowed a phone change with a single-word name and rejected a missing last name after an edit. Corrected submission, simulated 422 feedback, 256 rejection, 255 acceptance, error clearing and all three password visibility toggles passed.

The first strict grid check failed at 320px. Measurements against `9275a05` identified the same existing 4px Update Account button overhang at 320 and 375px, within the viewport. The final comparison passed at 320, 375, 600, 768 and 1440px. The new controls, help and long unbroken error text fit the grid at each width. The button and CSS are unchanged. The temporary fixture and browser profile were removed.

**Limitations and unverified behavior.** The single `fullname` column cannot reliably recover middle names or compound surname boundaries after reload. Exact preservation refers to the outgoing payload. Laravel still applies string trimming and requires a nonblank string of at most 255 characters, so it may trim or reject an invalid legacy value. No real API, database, migration, email, password history enforcement or persisted upload was exercised. Browser measurements cover the isolated form. Full-page visual acceptance, actual autofill and assistive technology behavior remain unverified.

## New Home PC authentication checkpoint - 2026-12-24

**Owner-reported results.** All nine manual browser scenarios passed, one after an SSL configuration fix. The separate final database cleanup check also passed. For the December 24, 2026 checkpoint (Philippine time), the owner supplied a summary of PowerShell output and browser screenshots reviewed by ChatGPT. Codex did not inspect the original captures, rerun these tests or independently verify the running revision, API target or database isolation.

### New Home PC setup reported by the owner

- **Git.** The local branch `fix/auth-ui-main-20261118` fast-forwarded from `a70de46` to `3222550` and matched the remote. The working tree was clean before documentation began.
- **Runtime.** Laravel 10.50.2 ran under standalone PHP 8.3.38 NTS x64 in `C:\php83`, with `C:\php83\php.ini`. The owner retained XAMPP PHP 8.5.13 and installed Composer 2.11.4, Node.js 24.24.0 and npm 11.21.3. Dependencies were installed from `composer.lock`, platform checks and package discovery passed, and a local application key was generated.
- **Database.** The owner imported the Office PC database as `ecommerce` on local MariaDB 10.11.19. Laravel confirmed the connection at `127.0.0.1`. phpMyAdmin showed 21 tables. Checks confirmed `password_histories`, `category_requests` and `users.reset_token_created_at`. The reset and password-history checks used the imported, email-verified test account (`user_id` 15, `eljunBuyer5`).
- **Migration records.** The imported ledger listed `2026_11_12_045623_create_password_histories_table` in batch 11 and `2026_11_13_073914_add_reset_token_created_at_to_users_table` in batch 12. No migrations were rerun.
- **Local access.** The junction `C:\xampp\htdocs\e-commerce\FrontEnd` points to `C:\xampp\htdocs\Api-e-commerceProj\FrontEnd`. The login page loaded under `http://localhost/e-commerce/FrontEnd` with the API at `http://127.0.0.1:8000/api`. Setup and the certificate fix required no tracked application changes.

### SSL failure and correction reported by the owner

1. The initial `POST /api/forgot-password` returned **HTTP 503 Service Unavailable**. The UI displayed "Unable to send the password reset email. Please try again later." The database check returned `true` for both `reset_token` and `reset_token_created_at` being `NULL` after the delivery failure.
2. Standalone PHP initially had empty `curl.cainfo` and `openssl.cafile` settings. An unauthenticated HTTPS request to `https://api.resend.com/domains` failed with cURL error 60, "SSL certificate problem: unable to get local issuer certificate."
3. The owner obtained the Mozilla CA bundle from `curl.se`, saved it as `C:\php83\cacert.pem` and set both `curl.cainfo` and `openssl.cafile` to that path in `C:\php83\php.ini`. Laravel Tinker confirmed both effective settings.
4. The same diagnostic returned **HTTP 401 Unauthorized**. This was expected without an API key and demonstrated HTTPS connectivity. Authenticated Resend API access was outside this diagnostic. The owner restarted the Laravel development server and repeated the browser request.

### Manual browser results reported by the owner

| Case | Result | Captured HTTP evidence | Browser and database observations |
|---|---|---|---|
| AUTH-BROWSER-07 | PASS after SSL fix | `POST /api/forgot-password` returned HTTP 503 initially and HTTP 200 on retry | "Reset Link Sent" appeared. The email reached the Gmail Inbox with the correct registered full name. Its link opened the local reset page. The database check returned `true` for a 64-character reset token and a non-null creation timestamp. Length alone establishes neither hashing nor expiry. |
| AUTH-BROWSER-08A | PASS | No reset Fetch/XHR observed | A seven-character password triggered the browser's eight-character minimum warning. This exercised frontend validation only. |
| AUTH-BROWSER-08B | PASS | No reset Fetch/XHR observed or HTTP status captured | Different passwords triggered "Passwords do not match." This exercised frontend validation only. |
| AUTH-BROWSER-09 | PASS | Reset POST returned HTTP 422 | Reusing the current password produced "You cannot reuse your current or any of your previous five passwords." |
| AUTH-BROWSER-10 | PASS | Successful reset POST status not captured | With a fresh link and an unused password, the UI showed "Password Reset" and "Your password has been reset successfully." A read-only check found one history row and returned `true` for both reset fields being `NULL`. |
| AUTH-BROWSER-11 | PASS | Reset POST returned HTTP 400 Bad Request | Reopening the consumed link and submitting another unused, matching password produced "Invalid or expired reset token." This demonstrated single use. Time-based expiry remains untested in the browser. |
| AUTH-BROWSER-12A | PASS | `POST /api/login` returned HTTP 401 Unauthorized | Login with the original password was rejected with "Wrong password." |
| AUTH-BROWSER-12B | PASS | Successful `POST /api/login` status not captured | The new password produced "Logged in successfully" and a redirect to customer `index.html`. The navbar showed the test username. |
| AUTH-BROWSER-13 | PASS | Reset POST returned HTTP 422 Unprocessable Content | After another reset email, reusing the original, now historical password produced the same rejection message as the current-password attempt. The history count remained one. Rejection added no row. |

**After successful login.** The subsequent user information, public brands, public products and cart requests each returned HTTP 200. These four responses establish only the statuses of the follow-up requests.

### Final reset-token clearance reported by the owner

**Evidence privacy.** Some owner-supplied browser screenshots
contained visible reset tokens. Do not reproduce unredacted
tokens in documentation or shared evidence. The final database
check confirmed that no outstanding reset token remained for
the tested account.

The intermediate check returned `1` history row and `false` for the combined null check. Clearance was still unconfirmed at that point. The owner supplied this final read-only Tinker command and output.

```powershell
php artisan tinker --execute="dump(DB::table('password_histories')->where('user_id', 15)->count()); dump(DB::table('users')->where('user_id', 15)->whereNull('reset_token')->whereNull('reset_token_created_at')->exists());"
```

```text
2
true
```

**Final check passed.** The account had two history rows, `reset_token = NULL` and `reset_token_created_at = NULL`. No reset token remained outstanding for this account. The check provides no evidence of wider token or session invalidation.

**Inferred.** The change is consistent with another successful reset. The owner supplied no final cleanup UI screenshot or HTTP status. Login with the final cleanup password remains unverified.

### Codex checks and remaining coverage

**Verified locally by Codex.** The Windows PowerShell checkout at `C:\xampp\htdocs\Api-e-commerceProj` was clean at `3222550` before the initial draft. File metadata identifies XAMPP's `php.exe` as PHP 8.5.13. In the separate XAMPP configuration at `C:\xampp\php\php.ini`, both CA settings point to the existing `C:\xampp\apache\bin\curl-ca-bundle.crt` with Mozilla data dated 2026-11-05. These observations apply only to XAMPP. Composer's installed package metadata and lock file list Laravel 10.50.2. In `FrontEnd/assets/js/config.js`, localhost selects `http://127.0.0.1:8000` for the API.

**Verified in code only.** In `BackEnd/app/Http/Controllers/AuthController.php`, `changeLockedPassword()` checks the current password and up to five previous hashes, records the outgoing hash and retains the latest five entries. On a successful reset, `resetPassword()` sets both `users.reset_token` and `users.reset_token_created_at` to `NULL`. Codex did not inspect database rows or reproduce these outcomes.

**Pending manual tests.** Check all five previous-password positions, the five-entry retention limit and pruning, time-based reset expiry including the exact boundary, concurrent reset attempts, reset versus profile changes, login with the final cleanup password and resend verification. Server-side logout invalidation, broader authorization and production checks remain open.

Only the reported scenarios update the December 22 follow-ups. The Office PC registration results and separate automated checks, including the Old Home PC Phase B suite, retain their original scope. All other pending tests remain open. This checkpoint does not establish complete authentication security coverage.

**Codex execution.** `git diff --check` passed (exit 0, no output). Codex ran no browser, API, email, database or automated application tests for this checkpoint.

## Office PC to Old Home PC browser evidence - December 22, 2026

**Provenance - owner-reported, not independently verified:** The owner reports the following local Office PC browser and database observations. Codex did not inspect screenshots, network captures, email contents or database rows, or reproduce these runtime cases during this documentation task. Verified local checkout: `C:/xampp/htdocs/e-commerce`, branch `fix/auth-ui-main-20261118`, HEAD `a2a7005`, with the existing uncommitted registration changes. The exact runtime revision, effective API/database targets and isolation were not independently verified. No exact HTTP status codes were captured for the applicable API/link/login outcomes; none are assigned below.

| Case | Owner-reported observation | Evidence limit |
|---|---|---|
| OFFICE-REG-01 | PASS - responsive registration layout observed at desktop and 320/375/600px | Visual observations only; not automated viewport/overflow measurements |
| OFFICE-REG-02 | PASS - required first and last name validation | Browser validation evidence; server-side required-name enforcement is not established |
| OFFICE-REG-03 | PASS - seven-character password rejected by frontend | Does not establish backend minimum-length rejection |
| OFFICE-REG-04 | PASS - password mismatch rejected by API with field feedback | Exact HTTP status not captured |
| OFFICE-REG-05 | PASS - customer registration succeeded without a middle name | Exact HTTP status not captured; only the reported customer path is covered |
| OFFICE-REG-06 | PASS - combined fullname persisted in the local database | Owner-reported database observation, not direct Codex inspection |
| OFFICE-AUTH-01 | PASS - unverified customer login rejected | Exact HTTP status not captured |
| OFFICE-VERIFY-01 | PASS for delivery - actual verification email received in Spam | Receipt does not establish Inbox placement or general deliverability |
| OFFICE-VERIFY-02 | PASS - verification link succeeded | Exact HTTP status not captured; raw JSON success UI recorded separately below |
| OFFICE-VERIFY-03 | PASS - database verification timestamp populated | Owner-reported database observation, not direct Codex inspection |
| OFFICE-AUTH-02 | PASS - verified customer login succeeded | Exact HTTP status not captured |

**Separate finding - verification success UI:** Owner reports that the verification link displayed raw JSON success output. Successful verification and the presentation issue are separate observations. A user-facing confirmation/return-to-login flow is a proposed follow-up, not implemented or approved by this documentation task.

**Separate finding - Spam placement:** Owner reports that the delivered verification message appeared in Spam. The cause and wider deliverability are not verified. This finding does not establish a sending-domain, provider or DNS fault and authorizes no configuration change.

**Pending on Old Home PC:** Forgot password, reset password, password-history browser testing and resend verification remain pending. Existing offline mocks and historical backend integration evidence do not close these manual browser cases. The specific owner-reported outcomes above supersede earlier pending statements only for those cases; broader security, concurrency and production coverage remains open.

**Transfer boundary:** The Office PC local test account and database do not automatically synchronize through Git. Uncommitted registration/documentation changes also do not automatically reach Old Home PC or GitHub. Before continuing, review and transfer the approved source changes through an owner-approved method, verify the destination revision and intended local API/disposable database, and agree on synthetic test-account setup. This handoff authorizes no database copy, account creation, mutation or migration. No account values, personal contact details, passwords, tokens, verification URLs or email contents are recorded.

**Checks executed for this documentation task:** Windows PowerShell / Node v24.15.0: `node --check FrontEnd/assets/js/registration.js` and `node --check FrontEnd/tests/auth-regression.test.cjs` PASS (exit 0, no output each); `node --test FrontEnd/tests/auth-regression.test.cjs` PASS (7 tests, zero failed/skipped); `node FrontEnd/tests/profile-image-upload.test.cjs` PASS (11 tests, zero failed/skipped); `node FrontEnd/tests/category-requests.test.cjs` PASS (offline scenario success message); `git diff --check` PASS (exit 0, no output). These tests use synthetic DOM/AJAX mocks, not real API/email/database connections. Only documentation was edited in this task; existing registration files, stashes and worktrees were preserved. Separate same-session second-pass review completed; ChatGPT review and human acceptance remain pending. No runtime/browser/database operation, migration, commit, push, merge or deployment was performed by Codex for this update. Earlier entries below retain their original evidence and limits.

## Registration name components - Office PC, 2026-12-22

**Approved scope / verified in Git:** `C:/xampp/htdocs/e-commerce`, Windows PowerShell, Node v24.15.0, branch `fix/auth-ui-main-20261118`, baseline `a2a7005`. Initially no tracked changes; existing untracked `.worktrees/` and three stashes preserved.

**Verified in code:** Required first/last and optional middle inputs use native name autocomplete. The handler trims components, joins non-empty components with one space and sends the existing `fullname` property. Blank required names and combined names over 255 Unicode code points (including inserted spaces) are rejected. Multiword names, Unicode, apostrophes and hyphens are retained. Backend fullname errors remain visible and associated with all name fields. Password length/confirmation/visibility markup, roles and email-failure feedback are preserved. Backend validation remains `required|string|max:255`; backend code was not changed or executed.

**Executed offline checks:**

- `node --check FrontEnd/assets/js/registration.js`, `node --check FrontEnd/assets/js/password-toggle.js`, `node --check FrontEnd/tests/auth-regression.test.cjs`: PASS, exit 0 each, no output.
- `node --test FrontEnd/tests/auth-regression.test.cjs`: PASS, 7 tests, 0 failed/skipped. Covers delivery warning/success; empty/whitespace required names; optional middle and trimmed multiword/Unicode/punctuation composition; unchanged payload/endpoint; combined 255/256-code-point boundaries and separators, including supplementary Unicode; backend fullname/password-confirmation/email/role feedback; native validation/autocomplete/password markup; existing reset validation and no token logging.
- `node FrontEnd/tests/category-requests.test.cjs`: PASS, exit 0, `PASS: offline category request script and markup scenarios`.
- `node FrontEnd/tests/profile-image-upload.test.cjs`: PASS, 11 tests, 0 failed/skipped.
- `git diff --check`: PASS, exit 0, no output, including after documentation edits.

**Responsive source review / visual limit:** Verified in code: new fields use `.row-2`; unchanged `auth.css` provides two `minmax(0, 1fr)` columns above 600px, one column at/below 600px, minimum-width-zero groups, full-width controls and short-screen scrolling. Browser inventory returned `The browser access host is unavailable`; native fallback returned `Computer Use was not approved to use Google Chrome`. No visual browser PASS is claimed. Desktop and 320/375/600px visual checks remain pending, including long names/error wrapping and scrolling.

**Limits / review:** Synthetic DOM/AJAX mocks execute actual frontend handlers without requests. Native browser validation bubbles, autofill, rendered layout and password-toggle interaction were not exercised; controls were checked by source/markup. No API, database, migration, seeder, backend integration, real email or production operation ran. Separate same-session second-pass source/diff review completed; independent ChatGPT review and human acceptance remain required. Historical evidence below is unchanged.

## AUTH-REGRESSION-001 GitHub handoff evidence - 2026-12-22

**Reported by owner / prior review:** ChatGPT independently reviewed the Phase A application diff against `a70de46`. JavaScript syntax checks and both offline frontend tests passed in ChatGPT's isolated review workspace. Their exact commands, output and individual test names were not supplied for this documentation update; they were not independently inspected or rerun here. The older Phase A entry below records the original Old Home PC environment, where those frontend checks were not run.

**Schema evidence:** The owner reports that Old Home PC schema and migration-ledger compatibility for the authentication changes was confirmed from owner-supplied PowerShell outputs; those outputs were not reexamined during this update. The Phase B entry below separately records Codex's local metadata and migration-ledger checks and their limits.

**Phase B / Codex-reported:** Nine prepared backend integration cases passed, with zero failures or skips. Individual results, the command, isolation evidence and limitations remain in the following historical entry. No test was rerun for this documentation-only handoff.

**Pending / next action:** Manual browser testing, real email delivery, concurrency and production testing remain pending. Synchronize with Office PC, verify an approved local target and synthetic records, and resume `AUTH-BROWSER-01`. Hostinger and Vercel deployment are deferred until local readiness review and require human approval.

## AUTH-REGRESSION-001 Phase B - controlled local integration, 2026-12-21

**Owner-approved scope / environment:** Old Home PC, Windows, `C:/xampp/htdocs/Api-e-commerceProj`; verified branch `fix/auth-ui-main-20261118` at `a70de4667ce337ae58deb03c0de1022171d993a8`. The uncommitted Phase A paths and both pre-existing stashes were present. PHP CLI 8.2.12 and local MariaDB 10.4.32 were used. This section supersedes only the Phase A statement that this suite had not yet run; the older section records its original time and scope.

**Isolation, verified locally:** Before creation, the requested `hanzgo_auth001_test_20261221` database and matching test account name were unused. Read-only `information_schema` and migration-ledger checks on local `ecommerce` confirmed both historical authentication migrations in batch 11, the relevant columns, InnoDB engines and cascading history FK. Only the `users` and `password_histories` table structures were copied using `SHOW CREATE TABLE`; no rows, hashes, tokens, triggers, routines or other business data were copied. Both test tables are InnoDB; 21 column definitions and seven index parts matched on the inspected metadata, and the test FK points within the test database and cascades. No test triggers exist. The dedicated account is restricted to SELECT, INSERT, UPDATE and DELETE on those two test tables, with no global or schema-level privileges; a direct attempt to read `ecommerce.users` was denied. The database and restricted account remain in place; the randomly generated account password was used only in memory and is not recorded.

**Execution:** A temporary PHP harness created the schema-only test tables and account, verified identity/privileges and empty tables, then launched from `BackEnd/`: `C:/xampp/php/php.exe -d allow_url_fopen=0 -d disable_functions=curl_exec,curl_multi_exec,fsockopen,pfsockopen,stream_socket_client,socket_connect vendor/phpunit/phpunit/phpunit --configuration phpunit.xml --no-coverage --do-not-cache-result --log-junit <temporary-file> tests/Feature/AuthenticationRegressionTest.php`. PHPUnit exited 0. Process-only settings supplied the test DB/account, testing environment, array cache/session/mail, synchronous queue, null broadcast/logging, a temporary application key and disabled proxy targets; the existing `.env` was not changed. The suite guards verified the effective configuration and test DB identity; mail calls in these scenarios were mocked. Inspected request paths did not invoke Firebase; PHP network functions were additionally disabled, but traffic was not independently monitored. The temporary harness and JUnit file were removed.

| Prepared case | Result |
|---|---|
| `test_reset_requires_a_recent_timestamp_and_consumes_the_token` | PASS |
| `test_forgot_generates_a_long_token_and_replaces_the_old_one` | PASS |
| `test_unverified_accounts_cannot_request_a_reset` | PASS |
| `test_current_and_five_previous_passwords_are_shared_across_both_paths` | PASS |
| `test_validation_and_failed_profile_change_do_not_update_the_account` | PASS |
| `test_profile_validation_and_ordinary_edits` | PASS |
| `test_reset_mail_failure_clears_only_its_own_token` | PASS |
| `test_reset_mail_failure_preserves_a_superseding_token` | PASS |
| `test_registration_failure_reports_account_created_and_mail_failure` | PASS |

**Failed / skipped:** none in the nine reported PHPUnit cases. **Rollback evidence:** the suite wraps each case in a transaction and registers rollback on teardown; both test tables had zero rows after the run, confirmed again by a separate admin read. This supports cleanup but is not an independent transaction trace or a concurrency test. The source database was only read by the preparation/verification commands, and the suite account was denied access to it; no migration, seeder, or test write was directed to `ecommerce`. Independent monitoring of unrelated concurrent changes to `ecommerce` was not performed.

**Not tested:** multi-connection races, independent transaction-failure injection, exact sub-minute expiry boundary, case-sensitive reset-token matching, real delivery, Firebase integration, successful registration/resend, login/logout, browser/frontend behavior, production, and broader authorization/security behavior. One post-run metadata query failed because it requested a nonexistent `information_schema.REFERENTIAL_CONSTRAINTS` column; a corrected join passed and confirmed the test FK. No application implementation was changed to obtain these results. ChatGPT and human review are required; no commit, push, merge or deployment was performed.

## AUTH-REGRESSION-001 Phase A - source and test preparation, 2026-12-21

**Environment:** Old Home PC, Windows PowerShell, `C:/xampp/htdocs/Api-e-commerceProj`, branch `fix/auth-ui-main-20261118`, baseline `a70de4667ce337ae58deb03c0de1022171d993a8`; initial worktree clean. Historical manual results below remain prior reported evidence and were not rerun.

**Checks executed:** `C:/xampp/php/php.exe -l` on `BackEnd/app/Http/Controllers/AuthController.php`, `BackEnd/tests/Feature/AuthenticationRegressionTest.php` and the two restored authentication migration files: PASS, each reported no syntax errors. `git diff --check`: PASS for tracked changes. Read-only line-content comparison of each restored migration with `bec8f9a`: MATCH; this does not establish database compatibility. Same-session second-pass source review covers locking, failure cleanup, frontend response handling and changed paths; it is not independent QA.

An initial PowerShell line comparison of historical handoff text reported a mismatch; Git's subsequent diff showed only the new inserted section and no deleted lines. The line comparison itself is not claimed as a pass.

**Prepared, not executed:** `BackEnd/tests/Feature/AuthenticationRegressionTest.php` has a pre-bootstrap guard for a separately approved local test database and synthetic fixtures; it covers reset timing/consumption, token replacement, current/previous-five history across paths, profile validation, and mocked reset/registration mail failures including supersession. Guards do not establish isolation or authorize execution. `FrontEnd/tests/auth-regression.test.cjs` covers mocked registration delivery feedback and reset field errors/console behavior. Node.js was unavailable on PATH and in checked standard locations, so JavaScript syntax checks and frontend tests were not executed. No PHPUnit, API, browser, database, migration, seeder, email or push operation ran.

**Still required after separate approval:** Independently verify an isolated disposable database and effective API/mail targets and reconcile schema and migration ledger. Execute prepared tests; add or conduct controlled multi-connection tests for simultaneous reset consumption, reset versus profile change, transaction rollback, and a failed delivery racing a newer request. Check exact expiration boundaries, case-sensitive token matching, registration/resend, email delivery behavior, role/profile and unrelated UI regression using synthetic records. No concurrency, delivery, live deployment, or comprehensive security result is claimed.

## Console token logging correction - local review, 2026-12-21

**Owner / approved scope:** Human owner authorized removal of the sensitive startup Console statement in FrontEnd/assets/js/product.js and updates to these two evidence documents, for ChatGPT and owner review. Office PC is owner-reported; checks ran locally in Windows PowerShell / Node at C:/xampp/htdocs/e-commerce. Verified in Git: branch fix/auth-ui-main-20261118, baseline 6d465390c544a43c966a978d2b05ca7b9b0b1be1, no initial tracked changes, existing untracked .worktrees/ and three stashes. No baseline discrepancy found.

**Verified in code / exact implementation:** Removed only console.log("adminProductApproval.js loaded", { token, usr, role, ip });, including its line ending. Token retrieval, user/role handling, authorization headers, Product Management and Category Request code and API contracts are unchanged. No backend or HTML change. The December 21 controlled-browser observation and GitHub verification are owner/ChatGPT-reported, not independently reproduced here. No actual session token was retrieved, reproduced or recorded.

**Checks actually executed:** node --check FrontEnd/assets/js/product.js - PASS (exit 0, no output); node FrontEnd/tests/category-requests.test.cjs - PASS (exit 0, "PASS: offline category request script and markup scenarios"); git diff --check - PASS (exit 0, no output). Tests used the existing offline synthetic DOM/AJAX harness; no API or database connection. Exact application diff review confirmed a single statement deletion. Separate same-session second-pass review checked the exact diff, comparison against HEAD with only that line removed (normalizing Git LF / working-tree CRLF), approved changed-path list and verbatim preservation of historical documentation. The initial byte assertion expected CRLF in the Git blob and stopped; the corrected LF-normalized comparison passed. This is not independent QA; ChatGPT and human acceptance remain pending.

**Separate findings / remaining risks:** Verified in code: remaining logs print full cart/product/order responses, a product detail object and raw xhr.responseText for cart, products, orders, categories, brands, approval/rejection and profile errors. Potential sensitive payload/error exposure is inferred; actual runtime contents and further token exposure are not verified. These logs remain unchanged and require separate review/scope. The known product-image HTTP 404 issue is unchanged. Historical references to outstanding Console token logging below describe the earlier state; only the specified startup statement is corrected locally. This change does not establish comprehensive security or production acceptance.

**Manual browser verification - PENDING / not verified:** On an owner-approved local target with synthetic accounts, confirm the API target and disposable environment before runtime work. Clear Console, disable Preserve log and hard reload Product Management for the relevant roles; confirm the removed startup message/object does not appear, without printing, copying or capturing any token. Check existing session/role UI and product loading/details; inspect request success/status without copying Authorization values. Check seller Category Request panel/history, validation and return to Product Management. Any submission/save/approval regression must use separately approved synthetic records. Record sanitized outcomes only.

**Evidence preservation:** Historical test evidence below is retained verbatim. No browser, backend integration, database or production checks were executed for this correction. Changed paths: FrontEnd/assets/js/product.js, docs/HANDOFF.md and docs/TESTING.md. Review and manual verification remain pending; no commit, push, merge or deployment authorized.

## CAT-REQ-001 Office PC integration evidence consolidation, 2026-12-02

**Provenance / scope:** Documentation-only consolidation of supplied reports; no runtime checks repeated. Environment is reported as Office PC local MySQL `ecommerce`; runtime revision, effective API/database configuration and isolation were not independently verified here. Migration evidence is Codex-reported (reported by a prior audit); integration results are owner-reported. These specific results supersede earlier blanket NOT TESTED statements. Earlier dated sections remain historical evidence of their respective tasks.

**Owner-approved retention:** Category Requests are retained when the referenced seller account is deleted, and `seller_id` becomes NULL. Verified in code: the migration declares nullable `seller_id` with `nullOnDelete()`. Runtime seller deletion was not independently tested here.

| ID | Result / provenance | Supplied evidence and limits |
|---|---|---|
| CAT-REQ-001-MIG-01 | PASS - Codex-reported | Targeted migration executed once against local MySQL `ecommerce`; schema, migration ledger entry and preservation checks reported as passing. The earlier MIG-01 handoff reported the executed migration command and successful completion. Neither the terminal output nor the database was independently reverified during this documentation-only consolidation. |
| CAT-REQ-001-04 | PASS - owner-reported | Seller submission success and request history visible; GET 200; POST 201 not independently captured. |
| CAT-REQ-001-04B | PASS - owner-reported | Pending request absent from Product category dropdown. |
| CAT-REQ-001-05 | PASS - owner-reported | Second seller GET 200; first seller's request absent. |
| CAT-REQ-001-06 | PASS - owner-reported | Unauthenticated history GET returned 401. |
| CAT-REQ-001-07 | PASS - owner-reported | Authenticated buyer history GET returned 403; screenshot supplied by owner, not independently inspected by Codex in this session. |
| CAT-REQ-001-08 | PASS - owner-reported | Authenticated buyer submission POST returned 403. |
| CAT-REQ-001-10 | PASS - owner-reported | Whitespace-only name rejected with 422; no new request visible. |
| CAT-REQ-001-11 | PASS - owner-reported | Client-supplied `status=approved` rejected with 422 and `fields` error; no request created per owner report. |
| CAT-REQ-001-12 | PASS - owner-reported | Description of 1,001 characters rejected with 422 and `description` error; no new request visible. |
| CAT-REQ-001-09 | NOT TESTED / deferred | Duplicate request behavior not exercised; implementation default remains separate from an approved duplicate policy. |

**Preserved browser evidence:** CAT-REQ-001-BROWSER-01/02/03 remain PASS - owner-reported. Their original evidence and limitations below are unchanged; blocked-request validation is distinct from later integration evidence.

**Evidence boundaries / outstanding tests:** Browser/API success, history retrieval and absence from displayed history do not constitute direct database row inspection. Persistence is inferred from reported retrieval/UI observations, not independently verified in rows. Pagination, rate-limit enforcement, inactive accounts and production behavior remain NOT TESTED. Guarded database-backed feature-suite execution, runtime seller-deletion behavior and rollback are not established by these reports. No comprehensive backend or production acceptance is claimed.

**Checks in this task:** Read-only Git/source/document inspection and `git diff --check` only; no application tests, API requests, browser tests, migrations or database operations. Human acceptance remains pending.

## Historical CAT-REQ-001 native validation correction, 2026-12-01

**Owner / baseline:** Owner-approved bounded local correction on `fix/auth-ui-main-20261118`, HEAD `f13ffcb4a01850ebc50da995a5dc72b7dcc555b9`. Pre-existing Office HTML formatting changes of unknown origin were initially retained as the temporary baseline. Final cleanup preserved the Office-formatted file in a byte-verified temporary backup: `C:/Users/REG_AD~1/AppData/Local/Temp/hanzgo-office-product-preserved-1796098864515.html`. The tracked HTML diff against `f13ffcb` now contains only removal of `novalidate` and the two maxlength additions, retaining one `required`; unrelated formatting is excluded. No Product form or Product JavaScript behavior was changed.

**Verified in code:** Category Request form no longer has `novalidate`; name has exactly one `required` and `maxlength="120"`; description has `maxlength="1000"`. Ordinary empty names use native required validation without a redundant inline message. Nonempty whitespace-only names use `setCustomValidity()` and `reportValidity()` and return before POST. Custom validity clears on input/change, form reset and observed seller-session change. Existing normalization, defensive length checks, HTTP 422 handling, submission lock, session protection and API payload/history contracts remain intact.

**Executed locally, Windows PowerShell / Node, synthetic offline DOM/AJAX only:** `node FrontEnd/tests/category-requests.test.cjs` PASS (offline category request script and markup scenarios); `node --check FrontEnd/assets/js/category-requests.js` PASS; `node --check FrontEnd/tests/category-requests.test.cjs` PASS; `git diff --check` PASS. Added assertions cover native-validation markup, whitespace/empty rejection without POST, corrected-name normalization and custom-error clearing on edit/reset/session change. Existing mocked submission/history/error/session assertions pass. Same-session second-pass source/diff review found only the approved validation differences in the final tracked HTML diff; this is not independent QA.

**Browser evidence / owner-reported:** CAT-REQ-001-BROWSER-01: PASS - owner-reported. CAT-REQ-001-BROWSER-02: PASS - owner-reported. CAT-REQ-001-BROWSER-03: PASS - owner-reported, December 1, 2026. BROWSER-03 confirmed native empty-name validation, whitespace-only rejection, and recovery with a valid name. Chrome DevTools blocked the Category Request API request. Codex did not repeat these browser tests or independently verify the manual evidence. The earlier Codex automation attempt was BLOCKED and is distinct from these manual passes.

**Limitations / acceptance:** Actual backend integration: NOT TESTED. Browser validation evidence does not establish successful backend submission or database persistence. Final cleanup reran the offline Category Request suite, both JavaScript syntax checks and `git diff --check`: PASS. The first documentation cleanup script stopped on a CRLF paragraph-boundary assertion before writing documentation; the corrected script completed. No database, migration or production access occurred. Owner and ChatGPT acceptance remain required; no commit, push, merge or deployment performed. Three stashes and untracked `.worktrees/` preserved.


## Historical CAT-REQ-001 Phase 2 - seller interface, 2026-11-30

**Scope / verified in code:** Product Management has a separate, initially hidden seller request/history panel, entry points alongside both Product category selects and near Create Product, and a dedicated `category-requests.js`. The script hides the Product view while the panel is open, sequences modal transitions, uses bearer-authenticated JSON requests, paginates and inserts request data as text. It invalidates displayed history and pending responses on observed session changes. It does not insert request IDs into product selects or add review actions. The API contract and Phase 1 test limitations remain unchanged.

**Scoped CSS correction:** ChatGPT review identified that Bootstrap's `d-flex` follows `d-none` and both use `!important`. The local `#addProductSection.d-none` rule has greater specificity and applies only when the action bar has `d-none`, leaving its existing `d-flex` rule applicable when that class is absent. The offline Category Request suite was rerun in Node REPL and passed with added source assertions for the utility order, markup, stylesheet order and the single scoped override. These checks establish the relevant source and CSS cascade reasoning; they do not measure browser-computed styles. An initial Node REPL invocation was not executed because its kernel had reset; the reinitialized rerun passed.

**Executed offline:** In the Node REPL, a `node:vm` wrapper executed `FrontEnd/tests/category-requests.test.cjs` against the actual UI script and markup: **PASS**. The harness parses the script with `vm.Script` and uses synthetic cookies, DOM nodes, Bootstrap modal event substitutes, a null network and manually completed AJAX calls. Its assertions cover seller/admin/customer/missing-session visibility, Create/Edit hide/show sequencing and mocked unsaved/file state, exact POST payload and bearer header, repeated submission suppression, validation, 201 plus history refresh/failure, pagination and stale-response rejection, text insertion, 401/403/422/429/network/500 responses, and session-change clearing. The reproducible normal-Node equivalent is `node FrontEnd/tests/category-requests.test.cjs` (Node was not available on the PowerShell PATH; that command itself was not executed).

PHP 8.2.12 CLI ran an inline `DOMDocument`/`DOMXPath` check with `LIBXML_NONET`: **PASS**, eight assertions for unique request form, separation from Product forms, action button placement/type, initially hidden seller controls/panel and no request-form category selector. A PowerShell comparison against `git show HEAD:FrontEnd/product.html` confirmed each existing Product form is unchanged after excluding its added request button. Before the scoped CSS correction, `git diff --exit-code HEAD -- BackEnd FrontEnd/assets/js/product.js FrontEnd/assets/js/config.js FrontEnd/assets/js/role-guard.js FrontEnd/assets/js/sidebar-role.js FrontEnd/category.html FrontEnd/assets/js/category.js FrontEnd/assets/css/responsive-fixes.css` passed. The stylesheet was subsequently modified only to add the approved `#addProductSection.d-none` visibility override. Bootstrap's existing `flex-wrap` and `text-break` utilities were verified in the bundled stylesheet. `git diff --check` passed. Same-session second-pass source review completed.

**NOT TESTED:** No browser, real Bootstrap DOM, real file input, accessibility technology, responsive rendering, API, database or migration was exercised. Mock file/state objects do not prove actual browser preservation, focus restoration or keyboard behavior. The Phase 1 database migration and integration tests remain unexecuted and unauthorized by this task; API/backend availability and authorization are not proven. Session changes are checked on focus, page visibility, interaction and a one-second poll, so cookie-change detection is not instantaneous. The existing frontend configuration can select the production API for a nonlocal host; verify the target and obtain separate approval before any real test. Human acceptance and independent review remain pending.

## Historical CAT-REQ-001 Phase 1 - backend foundation, 2026-11-30

**Scope / verified in code:** Add a separate request migration, model, active-seller bearer-token endpoints and a dedicated IP submission limiter. Existing Category/Product controllers, models, migrations, frontend and their route declarations are unchanged. The request API, provisional duplicate and retention decisions, and test gate are in `docs/CATEGORY_REQUESTS.md`. No UI, review endpoints or category creation from requests were added.

**Checks executed in local Windows PowerShell:** `C:\xampp\php\php.exe -l` passed for the new controller, model, migration, feature test, unit test, and changed routes/provider (PHP 8.2.12). From `BackEnd/`, `C:\xampp\php\php.exe vendor/phpunit/phpunit/phpunit --do-not-cache-result tests/Unit/ExampleTest.php` passed (1 test, 1 assertion); the targeted `tests/Unit/CategoryRequestModelTest.php` command passed (2 tests, 5 assertions). Each PHPUnit run reported one PHPUnit deprecation. The model tests use a null-PDO connection solely to construct a relationship and make no database connection. `--list-tests tests/Feature/CategoryRequestTest.php` listed the guarded cases; listing is not execution. `git diff --check` passed; an additional whitespace scan included untracked files. A source comparison confirmed existing Category and Product route blocks unchanged; a path-scoped Git comparison confirmed their controllers, models, original migrations and frontend unchanged. An initial unit run had one error because relationship construction lacked an Eloquent connection resolver; the null-PDO resolver was added and the rerun passed. An initial read command referenced a nonexistent middleware filename, and a Windows `rg` glob failed; subsequent targeted reads identified the correct file and migrations.

The model test was rerun with `--display-phpunit-deprecations`: 2 tests and 5 assertions passed; the reported deprecation is the existing PHPUnit XML configuration schema. Configuration was not changed.

**NOT TESTED:** No migration, database access, database-backed feature test, API request or browser test ran. Feature tests cover submission, ownership and status manipulation, validation, roles, own-only pagination/order, duplicates, rate limiting and category/product non-mutation, but these are proposed assertions, not passing integration evidence. No test database was created or independently verified. The test's configuration and empty/InnoDB guards are defense in depth, not proof of isolation or authorization; separately obtain owner approval and verify a disposable target before any database test. Runtime rate-limit proxy/cache behavior and current/deployed schemas are unverified. Existing Category/Product regression is limited to source/diff inspection, not runtime testing. Same-session second-pass review is not independent QA; human acceptance remains pending.

## UI-CATEGORY-001 - seller sidebar consistency, 2026-11-30

**Scope / verified in code:** The Dashboard Category item uses `#category`, initially hidden, so the existing shared sidebar script can show it for admins and hide it for sellers. The seller Manage Category shortcut is removed; the other shortcuts are unchanged. The existing role guard now permits only admins on `category.html`; its existing access-denied redirect handles signed-in sellers. The seller-only pending Category notification blocks were removed from `dashboard.js` and `navbar-role.js`; the admin blocks remain. Product category selection and backend Category routes were not changed. This client-side guard is not backend authorization.

**Checks actually executed:** In the Node REPL, `vm.Script` parsed `FrontEnd/assets/js/role-guard.js` and `FrontEnd/assets/js/sidebar-role.js`; in-memory execution with synthetic cookies and mocked location/session storage passed seven guard cases: admin, seller, customer and missing credentials on Category, plus seller access to Dashboard, Brand and Product. A mocked jQuery sidebar check passed admin, seller and missing-token visibility cases; seller selectors for Dashboard, Profile/account, Address, Brand, Product and Orders remained enabled. Dashboard markup assertions found exactly one initially hidden `#category` link and no Manage Category text. `git diff --exit-code -- FrontEnd/product.html FrontEnd/assets/js/product.js BackEnd` passed, showing those paths unchanged. These mocks do not establish rendered or navigable browser behavior. Initial `node --check` and `node -` attempts in PowerShell did not run because `node` was not on PATH; an initial Node REPL harness stopped at a sandbox-denied `git` subprocess before its assertions, and the revised in-memory harness passed. `git diff --check` passed.

**Notification follow-up checks:** Node REPL `vm.Script` parsed the complete modified `dashboard.js` and `navbar-role.js`. Extracted actual notification builders and helpers were executed in memory with populated and empty synthetic fixtures and compared against the same functions read from HEAD using `git show`: PASS. With pending categories, seller output omitted Category and all other seller items exactly matched HEAD, including product, brand and order notifications; admin output exactly matched HEAD, including the Category notification and link. The first combined harness was rejected before execution because it exceeded the 64,000-byte tool limit; the reduced harness passed. These are builder checks, not browser or live notification tests. The dashboard and navbar summary notification renderers are currently no-ops; the actual app notification bell is owned separately by `notification-bell.js`.

**Owner-reported manual browser results - 2026-11-30:** The human owner reported the following four PASS results. Codex did not independently execute the browser tests or verify the runtime revision or environment.

| Case | Owner-reported result | Observation |
|---|---|---|
| UI-CATEGORY-001-01 | PASS | Administrator Category sidebar was visible; Category Management was accessible and displayed normally, with Create Category visible. |
| UI-CATEGORY-001-02 | PASS | Seller Category sidebar was hidden, Manage Category was absent, direct Category access redirected, and other seller shortcuts remained visible. |
| UI-CATEGORY-001-03 | PASS | Seller navigated to Brand, Products, Orders and Profile. No data changes were performed. |
| UI-CATEGORY-001-04 | PASS | Seller Create Product Category dropdown displayed and approved categories were selectable; Edit Product showed the existing assigned category. No product changes were saved. |

**Limits / risk:** Codex did not perform browser, API or database tests for these owner-reported results. UI-CATEGORY-001-05, the planned notification behavior check, remains NOT TESTED. Live notification behavior, backend authorization and Category Request functionality were not tested by these cases or the synthetic builder checks. No Category Requests were implemented. Owner/ChatGPT review and human acceptance are pending.

## Brand deletion UI follow-ups - documentation update, 2026-11-30

**Provenance / environment - owner-reported:** The human owner manually reported these results on the Home PC using a local API. Codex did not execute the UI or API tests or review screenshots. The running revision, effective API/database configuration and database state were not independently verified.

| Test ID | Owner-reported result | Observation / limit |
|---|---|---|
| SELLER-04Q-R1 | PASS | An unused seller-owned test brand was found, its Delete Permanently button was visible, and the local API was confirmed. No deletion was performed. |
| SELLER-04Q-R2 | PASS | The deletion confirmation warning appeared and the owner clicked Cancel. No DELETE request was observed, and the brand remained after refresh. The owner corrected an earlier contradictory observation. |
| SELLER-04Q-R3 | PASS | The unused brand appeared in GET `/api/brands` with `deletion_eligible=true`, and Delete Permanently was visible. No deletion was performed. |
| SELLER-04Q-R4 | PASS | A referenced Test Brand appeared with `deletion_eligible=false`, and Delete Permanently was hidden. No deletion was performed. |

**Limits:** The original SELLER-04Q attempt remains BLOCKED in the historical ledger below; R1-R4 are separate follow-up cases. Actual permanent deletion and concurrency behavior remain NOT TESTED. The reported refresh observation is not an independent database inspection. These results do not establish production behavior or acceptance.

## Admin-only seller lookup guard - manual regression evidence, 2026-11-27

**Scope / status:** Separate frontend correction from BUG-BRAND-001 commit `3d10d20b36326c41971c5cef47dbcc3af0f4766e`. The functional invocation guard exists locally, uncommitted, in `FrontEnd/assets/js/brand.js`. After `load_user()`, only the admin role invokes `loadSellerLookup()`. Unrelated Brand formatting and remaining `product.js` formatting are excluded from the proposed commit.

**Evidence provenance:** SELLER-04AH through SELLER-04AN were manually tested by the human owner on November 27, 2026. ChatGPT reviewed owner-provided screenshots for SELLER-04AH, SELLER-04AJ, SELLER-04AK, SELLER-04AL, SELLER-04AM and SELLER-04AN. SELLER-04AI is supported by the owner's reported test results without independently reviewed screenshot evidence. Screenshot observations are limited to visible UI and Network results. Codex did not execute these browser tests or independently inspect the screenshots. Session details, backend authorization and database state were not independently verified except within the explicitly documented observations. The exact runtime revision and effective API/database configuration were not independently verified by Codex.

| Test ID | Owner-reported result | Observation / limit |
|---|---|---|
| SELLER-04AH | PASS | eljunSeller2: no `/api/sellers` request; correct brand display and controls. Owner-provided screenshots reviewed by ChatGPT. |
| SELLER-04AI | PASS | eljunSeller1: no lookup request; seller ownership controls preserved. Owner-reported results without independently reviewed screenshot evidence. |
| SELLER-04AJ | PASS | Administrator: GET `/api/sellers` returned HTTP 200; brand records and controls displayed correctly. Owner-provided screenshots reviewed by ChatGPT. |
| SELLER-04AK | PASS | Administrator: blocking `/api/sellers` did not prevent brand display. Request blocking was disabled and the normal HTTP 200 response restored. Owner-provided screenshots reviewed by ChatGPT. |
| SELLER-04AL | PASS | Signed-out visitor denied access; no `/api/sellers` request observed. Owner-provided screenshots reviewed by ChatGPT. |
| SELLER-04AM | PASS | Authenticated customer denied access; no `/api/sellers` request observed. Owner-provided screenshots reviewed by ChatGPT. |
| SELLER-04AN | PASS within access-control scope | Missing-token access-denial scenario: the screenshot reviewed by ChatGPT confirms redirection to the Login page; token deletion was owner-reported. No `/api/sellers` request was observed. Administrator role-cookie retention was not independently verified, and direct backend invalid-token rejection was not exercised. |

**Verified in code during the preceding read-only review:** `load_user()` reads the role synchronously before the invocation guard. Brand responses supply seller identity information, which the frontend caches before rendering; display helpers prefer embedded names before lookup-cache fallbacks. The `/api/sellers` route retains `admin.token` middleware, which independently validates authentication, account activity and administrator role. The frontend guard changes request initiation, not server authorization.

**Codex-executed checks:** During proposal preparation, `node --check FrontEnd/assets/js/brand.js` and `git diff --check` passed. Git inspection confirmed branch `fix/auth-ui-main-20261118`, HEAD `3d10d20b36326c41971c5cef47dbcc3af0f4766e`, an empty index and the remaining unrelated working changes. No browser, API or database checks were executed by Codex for this proposal.

**Limits / remaining risks:** The reported absence of a request does not prove backend denial. SELLER-04AN does not establish the stale-admin-cookie request path or direct invalid-token enforcement. Client role cookies are not an authorization boundary. Existing asynchronous lookup/render timing and missing seller-name fallback behavior remain beyond the reported response shapes. These tests do not establish comprehensive authorization, concurrency, database or production acceptance. Product-image 404 and Console token logging remain separate outstanding findings.

**Next action:** Owner/ChatGPT review the applied documentation additions. Obtain separate owner approval before selectively staging the guard and documentation. Preserve all historical documentation, unrelated formatting, `.worktrees/` and stashes. Commit, push, merge, deployment and database operations require separate authorization.

## BUG-BRAND-001 - local manual evidence consolidated, 2026-11-27

**Status:** The bounded inactive-existing-brand Edit Product correction in `FrontEnd/assets/js/product.js` and `FrontEnd/product.html` is IMPLEMENTED locally and manually TESTED within the reported scope below. These frontend changes are uncommitted. This is not full BUG-BRAND-001 closure, independent QA or production acceptance.

**Environment / revision:** Verified in Git during the preceding documentation inspection: `C:/xampp/htdocs/e-commerce`, branch `fix/auth-ui-main-20261118`, HEAD `4b4781427c630a14bc2fd2e5d13c668df1c16da4`, with local frontend modifications. HEAD alone does not identify the uncommitted application version tested. This entry consolidates owner-supplied evidence for the November 27, 2026 testing handoff. The exact running revision for each case, effective API/database configuration, database isolation and backup were not independently verified by Codex.

**Evidence provenance:**

- Owner-reported manual results: outcomes transcribed from the owner's supplied testing summary. Codex did not perform these browser tests.
- Owner-provided screenshots reviewed by ChatGPT: identified for SELLER-04X, SELLER-04AA and SELLER-04AB through SELLER-04AG. Codex did not independently examine these screenshots; their described observations are reported through the owner.
- Codex-executed static/in-memory checks: recorded separately below; these do not establish real browser, API or database behavior.
- Unverified behavior: database state was not independently inspected by Codex, and these results do not establish transaction isolation, concurrency safety or comprehensive integration coverage. Persistence is inferred from reported browser/API observations rather than direct database inspection.

| Test ID | Reported result | Observation / evidence limit |
|---|---|---|
| SELLER-04I/J/K/L/M/N/O/P | PASS for each, owner-reported | Completed seller Brand lifecycle tests. Individual steps, assertions and screenshots were not supplied to Codex; no additional case details are inferred. |
| SELLER-04Q | BLOCKED | The unused test brand was not identified. Not a pass or failure of deletion behavior. |
| SELLER-04R | PASS | The second seller could not manage Penshoppe. This records the reported tested flow, not comprehensive authorization coverage. |
| SELLER-04S | PASS | The second seller could select Penshoppe in Create Product. Successful product creation is not established by selection alone. |
| SELLER-04T | PASS | Men's Polo-Shirt was visible in the customer catalog. |
| SELLER-04U | FAIL | An inactive brand was selectable in Create Product; the backend rejected product creation. No exact HTTP status supplied. |
| SELLER-04U-R1 | PASS | The inactive brand was absent after refresh. This does not erase the original SELLER-04U failure or independently establish its cause. |
| SELLER-04U-R2 | Not executed | No result assigned. |
| SELLER-04U-R3/R4 | PASS | Corrected local dropdown filtering passed Create and Edit Product checks. These retests do not erase the original failure. |
| SELLER-04V | PASS | The seller's inactive Test Brand remained manageable. |
| SELLER-04W | PASS | The public Brand API included Penshoppe and excluded inactive Test Brand. No exact HTTP status supplied for this case. |
| SELLER-04X | PASS | Owner-provided screenshots reviewed by ChatGPT showed GET `/api/brands` returning HTTP 200, with Test Brand inactive and Penshoppe active. Codex did not inspect the screenshots or execute the request. |
| SELLER-04Y | BLOCKED | Initially inconsistent deletion-eligibility observations prevented a conclusion. Preserve this blocked result separately from its retest. |
| SELLER-04Y-R1 | PASS | A fresh API response showed `deletion_eligible=false` for Test Brand and the field absent for Penshoppe. Field absence alone does not establish that Penshoppe is deletable. |
| SELLER-04Z | PASS | Existing SELLER DELETE TEST remained associated with Test Brand, approved, with stock 7. |
| SELLER-04AA | PASS | An owner-provided screenshot reviewed by ChatGPT showed the public product API returning `{"data":[]}`. HTTP 200 was not independently verified from that screenshot. The empty response establishes only the reported request's visible response, not universal public invisibility. |
| SELLER-04AB | FAIL | Existing approved product SELLER DELETE TEST (product ID 4), assigned to deactivated Test Brand (brand ID 3), displayed a blank Edit Product Brand selection without explanation. |
| SELLER-04AC | PASS | Closing without submitting preserved the original brand association, approval and stock 7. |
| SELLER-04AD | PASS | The inactive-brand warning displayed with active replacement choices and no automatic replacement selection. |
| SELLER-04AE | PASS | Native required-field validation returned false; closing preserved the product. This establishes browser validation, not a new backend rejection test. |
| SELLER-04AF | PASS | Penshoppe remained selected for an active-brand product, without an inactive-brand warning. |
| SELLER-04AG | PASS | Create Product displayed active brands, excluded Test Brand, and closing the form created no product, according to the owner's browser observations. |

**Verified in code during the preceding implementation/documentation inspection:** The local loader retains the approved-and-active filter. Edit Product displays the assigned brand name separately from assignable choices, identifies confirmed inactivity or unavailable selection, leaves replacement choice empty, and explains brand-list loading failures. The warning uses text insertion and resets when opening the form. Active assigned brands remain selected. This correction changes no backend validation or approval workflow.

**Codex-executed checks from the preceding implementation task:** `node --check FrontEnd/assets/js/product.js` and `git diff --check` passed. A PowerShell here-string piped to Node exercised extracted local loader/display code with in-memory jQuery/AJAX substitutes: seven scenarios passed, covering false/0/"0" inactivity representations, active assignment, unavailable assignment, empty list and loading failure. Notice-reset source and HTML required/accessibility assertions passed. These were synthetic checks, not browser rendering, native form validation or API/database integration tests. Same-session second-pass diff review completed; it was not independent QA. The preceding documentation inspection ran read-only Git/source inspection and `git diff --check`; no browser or integration tests were rerun. No additional execution evidence is claimed for the proposal revision.

**Prior evidence and blocked work retained:** The November 24 read-only audit and November 25 implementation/static-check sections below remain historical records with their original evidence limits. Earlier statements that Codex had not performed browser or integration tests remain accurate for those tasks. The owner-supplied manual and screenshot-review evidence above adds scoped observations without converting blocked or unexecuted cases into passes. SELLER-04Q and SELLER-04Y remain BLOCKED in their original attempts; SELLER-04Y-R1 is a separate reported PASS. SELLER-04U-R2 was not executed. Real database, concurrency and deletion/history checks remain unverified except where prior records explicitly state otherwise.

**Outstanding findings / risks:** The separate `/api/sellers` authorization-warning issue, product-image 404 and Console token logging concerns remain owner-reported outstanding findings; no fixes or closure are included. A brand omitted from the scoped API response can only be labelled unavailable, not positively inactive. Browser rendering across devices, asynchronous modal-loading races, replacement-save integration, concurrent deactivation, stock conflicts, transaction/deadlock behavior, historical-reference protection and image cleanup remain unverified beyond explicitly recorded evidence. Existing frontend/backend original-stock request compatibility risks remain.

**Next action:** Owner/ChatGPT review the applied documentation additions. Preserve historical content, local source changes and stashes. Any continuation of blocked tests or additional runtime tests requires approved scope and a confirmed suitable synthetic local target. No application fixes, database operations, commits, pushes, merges or deployment are authorized by this documentation update.

## BUG-BRAND-001 pre-commit corrections - 2026-11-25

**Scope / verified in code:** The Create Brand role handler now toggles both the initially hidden parent and button for authenticated sessions with seller/admin roles; the existing API independently requires an active seller/admin. Product editing sends the quantity displayed when the edit form was populated as `edit_original_stock_quantity`. The save transaction locks the target Brand, then the current Product, rechecks ownership/original Brand and compares current stock with that snapshot. A mismatch returns HTTP 409 without saving or moving the replacement image; an unchanged snapshot permits an intentional stock edit applied to the locked row, even when the earlier model did not mark stock dirty. The form retains its values on error. Seller edits explicitly restore pending approval on the locked row; product stock/status rules remain in place. Replacement-image movement now occurs after the stock check while the transaction holds locks; filesystem changes still cannot roll back with the database.

**API compatibility:** This is a breaking request-contract change: product edit requires the nonnegative integer `edit_original_stock_quantity`; legacy or cached clients that omit it receive HTTP 422 and must be updated/refreshed. Stock mismatch returns a new HTTP 409. Frontend and backend versions must be coordinated. The snapshot compares quantities, not a monotonic version, so it cannot detect changes that later return to the same quantity.

**Checks actually performed:** `php -l` passed for Product, Brand, Cart and Checkout controllers and `routes/api.php`. Node REPL `new vm.Script` parsed `brand.js` and `product.js`; in-memory execution of the actual `load_user` handler checked initial hidden state, anonymous, seller, admin, customer, unknown role, logout and role transitions for both parent and child. The first visibility harness accidentally evaluated additional code because its end delimiter did not match line endings and failed with `document is not defined`; the corrected harness passed. Source checks covered the hidden form field and snapshot population, validation/409 mapping, existing stock endpoint, checkout lock and purchase validation. A mocked actual product submit handler retained values, showed a synthetic 409 message and re-enabled the button. PHP CLI stdin reflection ran the actual locked-save helper with in-memory DB/model stubs: matching/changed/zero/missing stock, owner/foreign owner, original Brand change, upload failure, creation without snapshot and inactive/unapproved Brand cases passed; the stale case did not save or invoke the upload callback. `git diff --check` passed. These are syntax, source and mocked checks, not live browser, database, transaction or concurrency tests.

**Remaining risks / next action:** The separate stock endpoint still accepts an absolute stock value without its own client snapshot, and unrelated concurrent account, approval, availability, and stock operations require further review. Real lock interleavings, deadlocks, deployment schemas and browser behavior remain unverified. Product image filename collisions and orphan files after a later database failure remain possible. Prior Brand deletion/history and shared-image limitations remain. Owner/ChatGPT must review the API compatibility change and perform controlled synthetic tests only after verifying the database target, isolation and an appropriate backup. Human acceptance is pending; no commit, push, merge or deployment was performed.

## BUG-BRAND-001 simplified implementation - non-destructive checks, 2026-11-25

**Scope / environment:** Owner approved local implementation and requested stopping before manual browser tests. Existing repository `C:/xampp/htdocs/Api-e-commerceProj`, branch `fix/auth-ui-main-20261118`, committed baseline `3c73f48684cbbb574b1d7f162012db58eb342e55`; UI-BRAND-001/002/003/004 were already uncommitted. No database, record, schema, migration, seeder or filesystem image was written by the checks below.

**Verified in code:** Brand deactivate/reactivate/delete authenticate active seller/admin accounts and enforce seller ownership; activity and deletion lock the Brand in transactions. Deletion performs locking reads for all product references and `product_edit_requests.brand_id`, returns HTTP 409 on references, and never deletes related records. Brand listing includes the owner's inactive approved brands and supplies an advisory deletion eligibility flag for manageable brands. Product creation and brand reassignment lock and recheck the target Brand before saving; checkout locks candidate Brands before products and revalidates association, while cart availability reflects Brand status. Public Brand/Product visibility and approval/rejection routes remain intact. Seller/admin cards show eligible delete and approved activity actions, with an irreversible delete confirmation and shared-brand warning.

**Conservative limitation:** Brand image files are deliberately retained after successful database deletion because the existing timestamp-based filenames can be shared or concurrently reused. Automatic post-commit cleanup is not implemented; safe shared-file synchronization or separate orphan cleanup remains work. Product image uploads still occur before the new locked save, so a failed recheck can leave an uploaded file; existing upload collision behavior is unchanged.

**Checks executed:**

- `php -l` passed for `BrandsController.php`, `ProductController.php`, `AddToCartController.php`, `CheckoutController.php`, and `routes/api.php`. Node REPL `new vm.Script(...)` parsed complete `brand.js`: PASS; the first REPL invocation reported an inactive-kernel reset and did not execute, retry passed.
- PHP stdin execution with synthetic in-memory model/query/response stubs exercised the actual Brand lifecycle controller methods: PASS for anonymous/inactive/customer and foreign-seller denial, owning seller deactivate/reactivate, admin management, pending activity denial, product and edit-history 409 conflicts, failed delete, and unused approved owner deletion. The first harness attempt failed before execution because a framework base class was not stubbed; the corrected harness passed. A separate real Laravel reflection check of `brandManagerError` passed for missing/inactive/customer, owner, foreign/unowned Brand and admin cases with synthetic objects and process-local SQLite memory configuration. Neither check touched a database.
- PHP synthetic in-memory stubs of the actual product assignment helper: PASS for inactive Brand rejection, approved/active creation, changed-Brand and foreign-owner rejection, and owner update. PHP synthetic cart-response stubs: PASS for active, inactive and pending Brand availability and response-field hiding; the first harness mistakenly expected an array for a string argument and failed, and the corrected harness passed. PHP reflection on actual checkout validation with synthetic objects: PASS for approved/active, inactive Brand, pending Brand and out-of-stock cases. These checks do not execute database locks or prove transaction isolation.
- Node REPL actual card-action renderer with synthetic brands: PASS for owned/foreign seller and admin actions, eligible/ineligible delete, active/inactive approved brands, pending/rejected actions and the UI-BRAND-004 label. PHP reconstruction of the pre-task frontend JS blob `5af6559e0f77ba1c150cf392e2dc4609b26a157d` after reversing this task's three scoped frontend changes passed; HTML/CSS pre-task object hashes remained `1709621ebf378f11092c000fc7b02d5fe769bc77` and `2bb55598f6e6508cc46ff19e9f785b253d25ffb8`.
- With process-local `APP_ENV=testing`, `DB_CONNECTION=sqlite`, `DB_DATABASE=:memory:`, `php artisan route:list --path=api/brands -v`: PASS; approve/reject retain admin middleware while deactivate/reactivate use controller authorization. `git diff --check`: PASS. The complete diff received a separate same-session second-pass review, not independent QA.
- A read-only connection identity query confirmed local MariaDB 10.4.32 at `127.0.0.1:3306` with selected schema `ecommerce`; the listener remains bound to `0.0.0.0`. This confirms a target only. Database isolation, production relationship, contents and an appropriate backup have not been verified. No application records were queried.

**Not verified / manual test gate:** No PHPUnit, migrations, seeds, browser, API/database integration, real file deletion, two-connection race or deadlock tests ran. The lock protocol relies on existing InnoDB foreign keys and participating application writers; `product_edit_requests.brand_id` has no Brand FK, so uncoordinated writers and transaction isolation can defeat historical-reference guarantees. Other product/checkout/cancellation locks and concurrent account changes require further review and testing. Do not treat this as production-level deletion safety. Controlled manual tests are not yet ready until the owner verifies the database is an isolated disposable environment, confirms an appropriate local backup, and ensures only synthetic records will be affected; owner/ChatGPT should then test sequentially. The prior Create Brand entry-point visibility concern remains. No commit, push, merge or deployment is authorized.

## BUG-BRAND-001 Phase 1 - read-only environment and schema audit, 2026-11-24

**Scope and method:** Owner approved investigation only, on `C:/xampp/htdocs/Api-e-commerceProj`, branch `fix/auth-ui-main-20261118`, baseline `3c73f48684cbbb574b1d7f162012db58eb342e55`. Read repository guidance, prior handoffs/backlog/testing, the Brand/Product/Cart/Checkout flows, routes, models, database config and migrations. Process/listener checks and PHP PDO metadata queries were made only over verified loopback TCP; queries selected server settings and `information_schema`/account-grant metadata, not application records. No database, account, table, fixture, migration, seed, reset or application-code change was made. The first CIM process query was denied; `Get-Process`, `netstat` and a loopback TCP connection provided the process/listener evidence. An initial PowerShell source-inspection command had a parse error and was rerun successfully. `git diff --check` passed.

**VERIFIED - local environment:** Laravel's uncached configuration selects MySQL at `127.0.0.1:3306`, database `ecommerce`; `DATABASE_URL` and `DB_SOCKET` are not set. The listener process is XAMPP `mysqld.exe`, MariaDB `10.4.32`, and the listener binds `0.0.0.0:3306`, not loopback only. The local metadata session reports `REPEATABLE-READ` and `foreign_key_checks=1`; this is not a guarantee about other sessions. All nine inspected tables (`brands`, `products`, `product_edit_requests`, `add_to_cart`, `checkouts`, `checkout_items`, `orders`, `order_items`, `checkout_seller_orders`) are InnoDB. The account used had global database-enumeration privilege, and the dedicated `hanzgo_brand_lifecycle_test` schema was not found. A metadata query found zero exact dedicated-schema rows in `mysql.db`; that does not rule out a pre-created account, wildcard/global grants or establish least privilege. No credentials, account names or customer data are recorded.

**NOT VERIFIED:** The existing `ecommerce` database's contents, provenance, production relationship, backups or suitability for testing; its local binding alone does not establish isolation. No disposable database or restricted account is verified. The wildcard listener and any forwarding/network access need separate review. Metadata describes this local schema, not deployed databases; no concurrency tests were executed.

**VERIFIED - local foreign-key metadata:** The table below lists the inspected lifecycle-table foreign keys and all metadata-visible inbound foreign keys to brands, products, checkouts and orders. `Index` means the referencing column is the leading column of an index. `D/U` are ON DELETE/ON UPDATE; `R` = RESTRICT, `C` = CASCADE, `N` = SET NULL. Constraint names are actual local metadata, not guesses from migrations. All rows below have a leading index.

| Referencing column → referenced column | Constraint | D/U | Index |
|---|---|---|---|
| `products.brand_id` → `brands.brand_id` | `products_brand_id_foreign` | C/C | yes |
| `products.category_id` → `categories.category_id` | `products_category_id_foreign` | C/C | yes |
| `products.seller_id` → `users.user_id` | `products_seller_id_foreign` | C/C | yes |
| `products.approved_by` → `users.user_id` | `products_approved_by_foreign` | N/R | yes |
| `brands.seller_id` → `users.user_id` | `brands_seller_id_foreign` | C/R | yes |
| `brands.approved_by` → `users.user_id` | `brands_approved_by_foreign` | N/R | yes |
| `add_to_cart.product_id` → `products.product_id` | `add_to_cart_product_id_foreign` | C/C | yes |
| `add_to_cart.user_id` → `users.user_id` | `add_to_cart_user_id_foreign` | C/C | yes |
| `checkout_items.product_id` → `products.product_id` | `checkout_items_product_id_foreign` | C/R | yes |
| `checkout_items.checkout_id` → `checkouts.checkout_id` | `checkout_items_checkout_id_foreign` | C/R | yes |
| `checkout_items.seller_id` → `users.user_id` | `checkout_items_seller_id_foreign` | N/C | yes |
| `checkout_items.cancelled_by` → `users.user_id` | `checkout_items_cancelled_by_foreign` | N/R | yes |
| `checkouts.user_id` → `users.user_id` | `checkouts_user_id_foreign` | C/C | yes |
| `checkouts.cancelled_by` → `users.user_id` | `checkouts_cancelled_by_foreign` | N/R | yes |
| `checkout_seller_orders.checkout_id` → `checkouts.checkout_id` | `checkout_seller_orders_checkout_id_foreign` | C/R | yes |
| `checkout_seller_orders.seller_id` → `users.user_id` | `checkout_seller_orders_seller_id_foreign` | R/R | yes |
| `checkout_seller_orders.cancelled_by` → `users.user_id` | `checkout_seller_orders_cancelled_by_foreign` | N/R | yes |
| `order_items.product_id` → `products.product_id` | `order_items_product_id_foreign` | C/C | yes |
| `order_items.order_id` → `orders.order_id` | `order_items_order_id_foreign` | C/C | yes |
| `orders.user_id` → `users.user_id` | `orders_user_id_foreign` | C/C | yes |
| `orders.location_id` → `locations.location_id` | `orders_location_id_foreign` | C/C | yes |
| `product_edit_requests.product_id` → `products.product_id` | `product_edit_requests_product_id_foreign` | C/R | yes |
| `product_edit_requests.seller_id` → `users.user_id` | `product_edit_requests_seller_id_foreign` | C/R | yes |

`product_edit_requests.brand_id` has no Brand foreign key and no leading index locally; its migration also defines neither. A brand deletion can cascade through `products` to cart, order items, checkout items and product edit requests; a user deletion can also cascade through `brands.seller_id`. Checkouts/order headers may remain while items are lost. Direct edit-request brand references can become orphaned. The audited constraints and delete/update rules match the corresponding repository migration definitions, including default RESTRICT update rules; no contradiction was found in this inspected subset. This does not establish that every deployed schema matches or that all indirect/historical references have been identified.

**VERIFIED - application flow:** `api/brands/{id}/approve`, `/reject`, `/deactivate` and `/reactivate` currently use admin middleware; the two activity controller methods do not independently check owner. The seller Brand index omits the seller's own inactive approved brands; public Brand index requires approved/active. Product public visibility filters Brand status/activity; product create/update test catalog usability separately before saving without a coordinating transaction. Current Brand deletion checks products outside a transaction, then removes the image before database deletion and does not check `product_edit_requests.brand_id`. Cart response/add/update check product state/stock without Brand activity. Checkout starts a transaction, locks cart rows then product rows and checks eagerly loaded Brand activity without locking the Brand row. Legacy `OrderController::createOrder` contains no Brand check in its source; no route to it was found in `routes/api.php`, and reachability through other entry points is not verified. `brand.js` filters seller cards using seller identity with a username fallback; server authorization must remain authoritative.

**INFERRED - concurrency:** Without coordination, brand deactivation can race a product assignment or checkout after its activity check. The existing deletion check can race insertion/reassignment; a successful cascade may remove product-linked historical items. The Brand image name is generated from a timestamp and extension, so shared filename collisions are possible; deleting an image after commit still needs a safe shared-reference policy. Actual races and existing historical references were not queried or demonstrated.

**PROPOSED - locking protocol for Phase 2:** Establish one order across all participating writes, including existing stock/cancel flows: lock selected cart rows first when needed; determine candidate IDs, then lock Brand rows by ascending primary key; then lock Product rows by ascending primary key, re-read/revalidate each product's brand and restart on changed/missing IDs; only then create checkout/order items and perform dependent writes. Product reassignment must include old and new Brand IDs in stable order and revalidate after locking. Deactivate/reactivate takes the Brand lock before validation/update. Deletion takes the Brand lock, performs current/locking reference reads for products and edit requests, refuses on any reference, deletes within the transaction, and handles any image cleanup only after commit with a shared-file safeguard. Product create/assignment holds the relevant Brand lock through its write. Test how InnoDB's foreign-key parent locks interact with concurrent inserts and updates; a plain snapshot `exists()` is insufficient. MariaDB documents that `FOR UPDATE` needs a transaction or disabled autocommit and that REPEATABLE READ consistent reads use a snapshot; index and isolation choices affect locking. [MariaDB FOR UPDATE](https://mariadb.com/docs/server/reference/sql-statements/data-manipulation/selecting-data/for-update), [MariaDB transaction isolation](https://mariadb.com/docs/server/reference/sql-statements/administrative-sql-statements/set-commands/set-transaction). Cart reads are advisory snapshots and should report Brand availability; cart add/update should recheck, while checkout performs the authoritative locked recheck. Existing checkout cancellation locks checkout/item rows before products, and the current checkout locks cart then products: audit every shared lock path and implicit FK lock for cycles, use deterministic ID ordering, retry deadlocks safely, and never hold locks while waiting for user input or external services. This is a proposal, not a proven deadlock-free implementation.

**PROPOSED - migration decision:** Option A (coordinated locks, reference checks and guarded deletion) can protect participating application paths if all writers obey the protocol and InnoDB behavior is tested; it cannot guarantee protection against uncoordinated writers or a newly inserted unreferenced `product_edit_requests.brand_id` without a database constraint, and a missing Brand index may make range locking expensive or isolation-dependent. Option B (separately approved schema hardening) should evaluate restrictive Brand/Product and edit-request references and preservation of product-linked order history; it offers database-enforced referential safeguards but requires an orphan/duplicate and historical-data audit, compatibility analysis, migration/rollback plan and owner approval. Brand FK hardening alone does not prevent direct product deletion cascading into order history. Recommend B as the durable safety target, with A as a potentially bounded interim only after a reviewed coverage/locking design and MySQL concurrency tests. No migration is authorized or created in Phase 1.

**PROPOSED - disposable test setup and evidence:** Under separate approval, provision a new isolated MySQL/MariaDB instance bound to loopback or otherwise network-isolated, and an empty `hanzgo_brand_lifecycle_test` schema; do not reuse `ecommerce`. Use a separate provisioning identity for schema setup and a dedicated least-privilege runtime test identity restricted to that one schema; grant only required DDL/DML and metadata privileges, remove DDL after setup where practical, and prohibit production, other-schema and global grants. Verify server identity, host/port, exact schema, privilege scope, InnoDB engine, FK checks and isolation, plus an explicit synthetic sentinel and fail-closed Laravel `APP_ENV=testing`/database guards before every test; loopback/name alone are not proof of isolation. Use separate Laravel test configuration and fake mail/queues/storage; do not alter live `.env` or expose credentials. With two independent connections and synchronization barriers, test both orderings of delete versus insert/reassignment, deactivate versus product assignment/checkout, checkout versus reassignment and multi-brand concurrent operations; include unauthorized/inactive users, all product states, edit-request references, failed transaction/image cleanup, retries and lock timeout/deadlock handling. Assert final rows, no historical cascades, stock/checkout state and expected HTTP outcomes using synthetic records; capture server version, isolation, schema, commands and pass/fail without data or secrets. Roll back transactional cases and use a separately approved disposable cleanup/recreate procedure for committed fixtures. Phase 1 performed none of this setup or testing.

## BUG-BRAND-001 - stopped during relationship and security review, 2026-11-24

**Scope / environment:** Owner approved the seller-owned Brand lifecycle task on Windows in `C:/xampp/htdocs/Api-e-commerceProj`, branch `fix/auth-ui-main-20261118`, committed baseline `3c73f48684cbbb574b1d7f162012db58eb342e55`. The owner instructed Codex to stop and report database relationship or security contradictions rather than weaken safeguards. No application code was changed for this task, and no production or unknown database was accessed.

**Verified in repository source:** The products migration declares `products.brand_id` with `ON DELETE CASCADE`; order and checkout item migrations cascade on product deletion. `product_edit_requests` also stores `brand_id` but its migration defines no foreign key to brands; no writer to that table was found in the inspected application code. The current `deleteBrands()` performs a nontransactional product existence check and removes the image before deleting the brand, so it does not meet the requested concurrent-deletion and failure safeguards. Product creation/assignment checks brand activity separately from saving. Checkout checks brand activity after locking product rows, but does not lock the brand itself; cart availability and add/update checks do not check brand activity. These are repository-source findings; actual deployed schema, database engine/isolation, historical rows and concurrent outcomes were not verified.

**Inference / reason stopped:** Granting seller lifecycle operations without a reviewed concurrency and historical-reference strategy could allow the requested safety guarantees to fail. The exact safe design depends on how existing constraints, all relevant writers, and checkout/deactivation are coordinated; the approved task forbids migrations and unrelated changes. A code-only strategy may be possible, but it has not been established or validated here. Owner review of the cross-controller/relationship scope and a confirmed disposable MySQL-compatible test environment are needed before implementation proceeds.

**Checks executed:** `php -l` passed for `BrandsController.php`, `ProductController.php`, `CheckoutController.php`, `AddToCartController.php`, and `routes/api.php`. With process-local `APP_ENV=testing`, `DB_CONNECTION=sqlite`, and `DB_DATABASE=:memory:`, `php artisan route:list --path=api/brands -v` passed and showed administrator middleware on approve/reject/deactivate/reactivate. Node REPL `new vm.Script(...)` passed for `FrontEnd/assets/js/brand.js` after an initial inactive-kernel reset did not execute. `git diff --check` passed. No PHPUnit, migrations, ownership, concurrency, browser, API or database integration tests were run. Existing UI-BRAND-001/002/003/004 changes and stash were preserved.

## UI-BRAND-004 - local source and synthetic verification, 2026-11-24

**Scope / environment:** Owner-approved Pending Brand availability label on Windows in `C:/xampp/htdocs/Api-e-commerceProj`, branch `fix/auth-ui-main-20261118`, baseline `3c73f48684cbbb574b1d7f162012db58eb342e55`. UI-BRAND-001/002/003 were already uncommitted. No application API or database was accessed.

**Verified in code / checks:** Node REPL `new vm.Script(...)` parsed the complete `FrontEnd/assets/js/brand.js`: PASS. `vm.runInContext(...)` executed the actual availability helper and card renderer with synthetic brands: PASS for Pending, including uppercase status normalized by the renderer; approved active and inactive badges; rejected and unknown `N/A`; and Pending irrespective of activity value. Removing the added Pending branch and calculating the Git blob reproduced the pre-task JavaScript hash `65b8cb574fa46ab70aaee380d3dc8ea23a5003b7`, confirming the remaining JavaScript, including UI-BRAND-002/003, was retained. `FrontEnd/brand.html` and `FrontEnd/assets/css/responsive-fixes.css` retained their pre-task Git object hashes `1709621ebf378f11092c000fc7b02d5fe769bc77` and `2bb55598f6e6508cc46ff19e9f785b253d25ffb8`; UI-BRAND-001/002/003 source is preserved. `git diff --check`: PASS. A separate same-session second-pass diff review was performed; this is not independent QA. The first Node REPL call reported an inactive-kernel reset and did not execute; retry passed.

**Not verified / next action:** These are source and synthetic checks; no browser visual, real API or database test was run. Owner should review and verify the label with synthetic brands in a confirmed isolated environment before acceptance. Earlier UI-BRAND-001/002/003 limitations, including the Create Brand entry-point visibility concern, remain. No commit, push, merge or deployment is authorized.

## UI-BRAND-003 - local source and synthetic verification, 2026-11-24

**Scope / environment:** Owner-approved local Create Brand modal refresh on Windows in `C:/xampp/htdocs/Api-e-commerceProj`, branch `fix/auth-ui-main-20261118`, baseline `3c73f48684cbbb574b1d7f162012db58eb342e55`. UI-BRAND-001 and UI-BRAND-002 were already uncommitted. No application API, database or production configuration was accessed.

**Verified in code:** `#brandModal` now uses a scrollable large dialog, role-specific notice and submit label, the original required name/description/image fields, a contained image preview and a separate footer. Preview selection checks JPEG/PNG/GIF signatures and image loading; reset, replacement, invalid image and success clear or revoke preview URLs. Form errors preserve entered values; a submission guard prevents duplicate in-flight requests. Existing authenticated POST/FormData behavior remains. The success message uses the returned brand status, with a neutral fallback; error alerts avoid raw server response text.

- Node REPL `new vm.Script(...)` and `vm.runInContext(...)` of the actual create-modal handler with synthetic files and mocked form, DOM, URL, AJAX, FormData and alerts: PASS for seller/admin notices and labels; required-field checks; JPEG, PNG, GIF87a and GIF89a signatures; invalid, unreadable and failed image loads; clear/reset, revoked URLs and stale asynchronous read suppression; duplicate submission, mocked 422/500/network errors, preserved values and retry; pending and approved success, reset and reload. Checked URL, method, headers, submitted form values, `processData` and `contentType`. The first Node REPL call reported a reset and did not execute; retry passed. These are mocked checks, not browser image decoding or API tests.
- PHP 8.2.12 CLI DOM/XPath against `git show HEAD:FrontEnd/brand.html`: PASS for original field IDs, names, types and required flags, placeholder, image label/accepted formats, hidden unique preview, notice, scrollable modal classes, form/header/body/footer structure and button order. Bundled Bootstrap source contains scrollable body and header/footer rules. Node REPL targeted CSS brace and declaration checks passed for the scoped width and contained preview.
- PHP Git-blob reconstruction: replacing only the Create Brand modal, create-handler section and new modal CSS with their prior versions reproduced the pre-task working-copy HTML (`30e22faf8172424b9690d2dae2cbcbd7a5c019e7`), JavaScript (`df7445ceaf93dd244835e1a6c75242e3f27b10b8`) and CSS (`90bd379a18c2b1b6aac3749aa96396bed7b34c43`) blobs. This confirms preservation of UI-BRAND-001/002 and the rest of those source files. `git diff --check`: PASS. The complete diff received a separate same-session second-pass review, not independent QA.

**Not verified / next action:** No browser visual, native validation, image decode, real API or database tests were performed. The previously observed Create Brand visibility issue remains: the parent has `d-none`, and `load_user()` changes the child button's visibility only, showing it for sellers and hiding it for administrators. Inferred from source, the parent may keep the entry point hidden; actual rendering and access require browser verification. Existing visibility/authorization rules were not changed under this modal scope. The owner should verify entry-point access, seller/admin modal behavior, scrolling and all success/error flows with synthetic data in a confirmed isolated environment. Human acceptance remains pending; no commit, push, merge or deployment is authorized.

## UI-BRAND-002 - local source and synthetic verification, 2026-11-24

**Scope / environment:** Owner-approved Brand edit modal on Windows at `C:/xampp/htdocs/Api-e-commerceProj`, existing branch `fix/auth-ui-main-20261118`, committed baseline `3c73f48684cbbb574b1d7f162012db58eb342e55`. UI-BRAND-001 was already uncommitted. All records and responses in the checks below were synthetic; no application API or database was accessed.

**Verified in code:** The edit form is the scrollable Bootstrap modal content, with header and footer outside the body; status-based notices, optional replacement image, compact contained preview, mode-specific submit labels, submission guard and reopen reset were added. The existing POST/FormData method override and confirmation flows remain. An in-flight submission keeps the submit button disabled across reopen; stale detail responses are ignored. The existing image URL/show/hide behavior is retained.

- Node REPL `new vm.Script(...)` and `vm.runInContext(...)` of the actual edit-opening and submit-handler source with mocked jQuery, AJAX, FormData and alerts: PASS for pending, approved, rejected, missing and unexpected status notices, titles and labels; values, image URL, missing-image hide and file reset; overlapping detail responses; duplicate submission and reopening during an in-flight request; synthetic 422 and 500 failures, retry and success. Each mode was checked for its restored label and success title. The mock checked POST URL, method, authentication/Accept headers, FormData form and `_method`, `processData`, `contentType`, modal hide and refresh callback. No browser or network was involved.
- PHP 8.2.12 CLI DOM/XPath with baseline `git show HEAD:FrontEnd/brand.html`: PASS for the original named field IDs, types, values and required attributes, implicitly associated replacement-image label, preview, dialog classes, direct form header/body/footer, notice placement and Close/submit order. A separate PHP source comparison, after CRLF normalization, confirmed HTML outside the edit modal and the existing three delegated edit click handlers and confirmation dialogs match HEAD. Bundled Bootstrap source includes scroll-body and fixed header/footer rules. The first comparison failed because line endings were not normalized, and its error reporter then used an unavailable `STDERR` constant; the corrected comparison passed.
- Node REPL targeted CSS brace/declaration checks: PASS for the scoped width, 130px preview limit and `object-fit: contain`. PHP Git-blob calculation after removing the new modal CSS reproduced the pre-task UI-BRAND-001 CSS blob `88e02fd66972fa4ec74480b04097ac45f2a3891b`. These are source checks, not visual rendering or full CSS validation.
- `git diff --check`: PASS. Complete diff and scope received a separate same-session second-pass review; this is not independent QA.

**Not verified / next action:** Browser automation remained unavailable (the Playwright module failed to import in the prior UI-BRAND-001 task); no browser visual, scrolling, file-selection, native validation, real API or database testing was done. The existing HTML has duplicate `image` and `editBrandModalLabel` IDs shared with other modals; the edit upload uses an implicit label while retaining the required input ID, but the duplicate title ID remains an accessibility risk for separate review. Test all three modes, mobile/desktop layout, footer access and close/reopen interactions with synthetic data in a confirmed isolated environment. Human acceptance is pending. No commit, push, merge or deployment is authorized.

## UI-BRAND-001 - local source and synthetic verification, 2026-11-24

**Scope / environment:** Owner-approved Brand Management alignment on Windows, `C:/xampp/htdocs/Api-e-commerceProj`, branch `fix/auth-ui-main-20261118`, baseline `3c73f48684cbbb574b1d7f162012db58eb342e55`. The request referenced a ChatGPT CSS patch but did not include its text; the implementation follows the stated alignment requirement. No application API or database was accessed.

**Verified in code:** `FrontEnd/assets/css/responsive-fixes.css` makes the card content a flex column, pushes the actions to its bottom, and right-aligns them. The same markup and selectors are used by both seller and administrator cards, so the CSS affects both. The existing narrow-screen `width: 100%` button rule remains. Brand markup, action generation, event handlers, API calls and Product Management source were not changed.

- Node REPL `new vm.Script(src)` and `vm.runInContext(...)` of the actual `brand.js` source before its document-ready handler: PASS for four synthetic seller cards (approved active, approved inactive, pending and rejected). Checked expected action classes and ordering, activity action, image/content/badges/description/metadata/action markup and rejection reason. Source assertions found delegated click bindings for View, Edit, Request Edit, Edit & Resubmit and the shared activity handler. This did not invoke handlers or contact an API.
- Node REPL stylesheet checks: PASS for balanced braces, expected declarations on both changed selectors and the existing `max-width: 575.98px` full-width button rule. PHP 8.2.12 CLI with the installed Symfony `CssSelectorConverter::toXPath()` parsed `.brand-card-content`, `.brand-card-actions` and `.brand-card-actions .btn`: PASS. These are targeted syntax/source checks, not a full stylesheet parser or rendering test.
- `git diff --check`: PASS. A separate same-session second-pass review of the complete diff and changed-file scope was performed; this is not independent QA.

**Not verified / next action:** Automated browser launch was unavailable because the installed Playwright module failed to import; no browser layout or visual test was performed. Desktop and narrow-screen positioning, wrapping, images, badges and action interaction require owner review with synthetic data in a confirmed isolated environment. The Node command and Python package checks on PATH were unavailable; Node REPL was used instead. Human acceptance remains pending; no commit, push, merge or deployment is authorized.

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
