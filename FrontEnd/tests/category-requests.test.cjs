// Offline tests of the actual page script with synthetic DOM, modal and AJAX substitutes.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const frontend = path.resolve(__dirname, '..');
const source = fs.readFileSync(path.join(frontend, 'assets/js/category-requests.js'), 'utf8');
const html = fs.readFileSync(path.join(frontend, 'product.html'), 'utf8');
const bootstrapCss = fs.readFileSync(path.join(frontend, 'assets/css/bootstrap.min.css'), 'utf8');
const responsiveCss = fs.readFileSync(path.join(frontend, 'assets/css/responsive-fixes.css'), 'utf8');
new vm.Script(source);

function harness(role = 'seller') {
  const cookies = { token: 'synthetic-token', username: 'synthetic-seller', role };
  const requests = [];
  const windowEvents = {};
  const documentEvents = {};
  let sessionPoll = null;
  const ids = ['categoryRequestsPanel', 'categoryRequestForm', 'categoryRequestName',
    'categoryRequestDescription', 'categoryRequestSubmit', 'categoryRequestMessage',
    'categoryRequestHistory', 'categoryRequestHistoryStatus', 'categoryRequestPagination',
    'categoryRequestPrevious', 'categoryRequestNext', 'categoryRequestPage', 'categoryRequestBack',
    'categoryRequestNameError', 'categoryRequestDescriptionError', 'requestCategoryFromCreate',
    'requestCategoryFromEdit', 'openMyCategoryRequests', 'categoryRequestRefresh', 'productModal', 'editProductModal',
    'productSummarySection', 'addProductSection', 'productListSection'];
  let focused = null;
  class Node {
    constructor(id = '') {
      this.id = id; this.events = {}; this.modalEvents = {}; this.modalCalls = [];
      this.attributes = {}; this.children = []; this.value = ''; this.textContent = '';
      this.disabled = false; this.className = '';
      const classes = new Set();
      this.classList = {
        add: (x) => classes.add(x), remove: (x) => classes.delete(x),
        contains: (x) => classes.has(x),
        toggle: (x, force) => { const enabled = force === undefined ? !classes.has(x) : force; enabled ? classes.add(x) : classes.delete(x); return enabled; },
      };
    }
    addEventListener(name, fn) { this.events[name] = fn; }
    dispatch(name) { const event = { preventDefault() { event.prevented = true; }, prevented: false }; this.events[name].call(this, event); return event; }
    setAttribute(name, value) { this.attributes[name] = value; }
    removeAttribute(name) { delete this.attributes[name]; }
    getAttribute(name) { return this.attributes[name] ?? null; }
    appendChild(child) { this.children.push(child); }
    replaceChildren(...children) { this.children = children; }
    setCustomValidity(message) { this.validationMessage = message; }
    reportValidity() { this.validityReports = (this.validityReports || 0) + 1; return !this.validationMessage && Boolean(this.value); }
    focus() { focused = this.id; }
  }
  const nodes = Object.fromEntries(ids.map((id) => [id, new Node(id)]));
  const controls = ['requestCategoryFromCreate', 'requestCategoryFromEdit', 'openMyCategoryRequests'].map((id) => nodes[id]);
  controls.forEach((node) => node.classList.add('d-none'));
  nodes.categoryRequestsPanel.classList.add('d-none');
  nodes.categoryRequestPagination.classList.add('d-none');
  nodes.categoryRequestForm.reset = () => { nodes.categoryRequestForm.dispatch('reset'); nodes.categoryRequestName.value = ''; nodes.categoryRequestDescription.value = ''; };
  const document = {
    getElementById: (id) => nodes[id], createElement: (tag) => new Node(tag),
    querySelectorAll: () => controls,
    addEventListener: (name, fn) => { documentEvents[name] = fn; },
  };
  function $(arg) {
    if (typeof arg === 'function') { arg(); return; }
    return {
      one: (name, fn) => { arg.modalEvents[name] = fn; return { modal: (action) => arg.modalCalls.push(action) }; },
      modal: (action) => arg.modalCalls.push(action),
    };
  }
  $.cookie = (name) => cookies[name];
  $.ajax = (options) => { requests.push(options); };
  const window = { APP_CONFIG: { API_BASE_URL: 'https://synthetic.invalid' }, addEventListener: (name, fn) => { windowEvents[name] = fn; }, setInterval: (fn) => { sessionPoll = fn; } };
  vm.runInNewContext(source, { document, window, jQuery: $, Date, Number, JSON, String, Array, Boolean });
  const respond = (request, status, body = {}, headers = {}) => {
    const xhr = { status, responseJSON: body, getResponseHeader: (name) => headers[name] ?? null };
    if (status >= 200 && status < 300) request.success?.(body, 'success', xhr);
    else request.error?.(xhr, status === 0 ? 'timeout' : 'error');
    request.complete?.(xhr);
  };
  const modalEvent = (id, name) => { const fn = nodes[id].modalEvents[name]; assert.ok(fn, `${id} ${name}`); delete nodes[id].modalEvents[name]; fn(); };
  return { nodes, controls, requests, cookies, respond, modalEvent, windowEvents, documentEvents, pollSession: () => sessionPoll(), focused: () => focused };
}

const page = (data = [], current = 1, last = 1) => ({ data, current_page: current, last_page: last, per_page: 15, total: data.length });
const click = (h, id) => h.nodes[id].dispatch('click');
const open = (h) => click(h, 'openMyCategoryRequests');
const submit = (h, name = '  Synthetic  name  ', description = 'example') => {
  h.nodes.categoryRequestName.value = name; h.nodes.categoryRequestDescription.value = description;
  return h.nodes.categoryRequestForm.dispatch('submit');
};

for (const role of ['admin', 'user', '']) {
  const h = harness(role);
  assert.ok(h.controls.every((item) => item.classList.contains('d-none')));
  open(h); assert.equal(h.requests.length, 0);
}
{
  const h = harness(); delete h.cookies.token; h.windowEvents.focus();
  assert.ok(h.controls.every((item) => item.classList.contains('d-none')));
  open(h); assert.equal(h.requests.length, 0);
}
{
  const h = harness(); delete h.cookies.username; h.documentEvents.visibilitychange();
  assert.ok(h.controls.every((item) => item.classList.contains('d-none')));
  open(h); assert.equal(h.requests.length, 0);
}
for (const [button, modal] of [['requestCategoryFromCreate', 'productModal'], ['requestCategoryFromEdit', 'editProductModal']]) {
  const h = harness();
  assert.ok(h.controls.every((item) => !item.classList.contains('d-none')));
  const unsaved = { category: '4', brand: '7', detail: 'unsaved', stock: '12', file: { name: 'synthetic.png' }, mode: 'request-edit' };
  h.nodes[modal].unsaved = unsaved;
  click(h, button);
  assert.deepEqual(h.nodes[modal].modalCalls, ['hide']);
  assert.ok(h.nodes.categoryRequestsPanel.classList.contains('d-none'));
  assert.equal(h.requests.length, 0);
  h.modalEvent(modal, 'hidden.bs.modal');
  assert.ok(!h.nodes.categoryRequestsPanel.classList.contains('d-none'));
  assert.ok(h.nodes.addProductSection.classList.contains('d-none'));
  assert.ok(h.nodes.productListSection.classList.contains('d-none'));
  assert.equal(h.focused(), 'categoryRequestsPanel');
  assert.equal(h.requests.length, 1);
  click(h, 'categoryRequestBack');
  assert.ok(!h.nodes.addProductSection.classList.contains('d-none'));
  assert.ok(!h.nodes.productListSection.classList.contains('d-none'));
  assert.deepEqual(h.nodes[modal].modalCalls, ['hide', 'show']);
  h.modalEvent(modal, 'shown.bs.modal');
  assert.equal(h.focused(), button);
  assert.equal(h.nodes[modal].unsaved, unsaved);
  assert.equal(unsaved.file.name, 'synthetic.png');
  assert.equal(h.requests.length, 1);
}
{
  const h = harness(); open(h);
  assert.equal(h.requests[0].headers.Authorization, 'Bearer synthetic-token');
  h.respond(h.requests[0], 200, page());
  assert.match(h.nodes.categoryRequestHistoryStatus.textContent, /No category requests/);
  assert.ok(submit(h).prevented);
  assert.equal(h.requests.length, 2);
  const post = h.requests[1];
  assert.equal(post.method, 'POST'); assert.equal(post.headers.Accept, 'application/json');
  assert.equal(post.contentType, 'application/json');
  assert.deepEqual(JSON.parse(post.data), { name: 'Synthetic name', description: 'example' });
  assert.equal(post.headers.Authorization, 'Bearer synthetic-token');
  assert.equal(h.nodes.categoryRequestSubmit.disabled, true);
  assert.equal(h.nodes.categoryRequestName.disabled, true);
  assert.equal(h.nodes.categoryRequestDescription.disabled, true);
  submit(h); assert.equal(h.requests.length, 2);
  h.respond(post, 201, { data: { status: 'pending' } });
  assert.equal(h.nodes.categoryRequestName.value, '');
  assert.equal(h.nodes.categoryRequestName.disabled, false);
  assert.equal(h.nodes.categoryRequestDescription.disabled, false);
  assert.match(h.nodes.categoryRequestMessage.textContent, /submitted/i);
  assert.equal(h.requests.length, 3); assert.equal(h.requests[2].data.page, 1);
  h.respond(h.requests[2], 500);
  assert.match(h.nodes.categoryRequestMessage.textContent, /submitted/i);
  assert.match(h.nodes.categoryRequestHistoryStatus.textContent, /unavailable/i);
}
{
  const h = harness(); open(h); h.respond(h.requests[0], 200, page());
  submit(h, '   '); assert.equal(h.requests.length, 1); assert.match(h.nodes.categoryRequestName.validationMessage, /whitespace/); assert.equal(h.nodes.categoryRequestName.validityReports, 1);
  submit(h, 'x'.repeat(121)); assert.equal(h.requests.length, 1);
  submit(h, 'valid', 'x'.repeat(1001)); assert.equal(h.requests.length, 1);
}
for (const status of [401, 403, 422, 429, 0, 500]) {
  const h = harness(); open(h); h.respond(h.requests[0], 200, page()); submit(h, 'valid');
  const errors = status === 422 ? { errors: { name: ['<script>unsafe</script>'] } } : {};
  h.respond(h.requests[1], status, errors, { 'Retry-After': '30' });
  assert.equal(h.nodes.categoryRequestName.value, 'valid');
  assert.equal(h.nodes.categoryRequestSubmit.disabled, false);
  assert.equal(h.requests.length, 2);
  const expected = { 401: /sign in/i, 403: /seller/i, 422: /check/i, 429: /30 seconds/i, 0: /uncertain/i, 500: /uncertain/i };
  assert.match(h.nodes.categoryRequestMessage.textContent, expected[status]);
  if (status === 422) assert.equal(h.nodes.categoryRequestNameError.textContent, '<script>unsafe</script>');
  click(h, 'categoryRequestRefresh'); assert.equal(h.requests.length, 3);
}
{
  const h = harness(); open(h);
  const item = { proposed_name: '<img src=x onerror=1>', description: '<script>bad</script>', status: '<b>pending</b>', created_at: null, updated_at: null };
  h.respond(h.requests[0], 200, page([item], 1, 2));
  assert.equal(h.nodes.categoryRequestHistory.children[0].children[0].textContent, item.proposed_name);
  assert.equal(h.nodes.categoryRequestHistory.children[0].children[1].textContent, item.description);
  assert.match(h.nodes.categoryRequestHistory.children[0].children[2].textContent, /<b>pending<\/b>/);
  click(h, 'categoryRequestNext'); assert.equal(h.requests[1].data.page, 2);
  click(h, 'categoryRequestRefresh'); assert.equal(h.requests[2].data.page, 1);
  h.respond(h.requests[2], 200, page([{ proposed_name: 'New data' }]));
  h.respond(h.requests[1], 200, page([{ proposed_name: 'Stale data' }], 2, 2));
  assert.equal(h.nodes.categoryRequestHistory.children[0].children[0].textContent, 'New data');
}
{
  const h = harness(); open(h); h.respond(h.requests[0], 200, page([{ proposed_name: 'One' }], 1, 2));
  click(h, 'categoryRequestNext'); h.respond(h.requests[1], 200, page([{ proposed_name: 'Two' }], 2, 2));
  assert.equal(h.nodes.categoryRequestPage.textContent, 'Page 2 of 2');
  assert.equal(h.nodes.categoryRequestNext.disabled, true);
  click(h, 'categoryRequestPrevious'); assert.equal(h.requests[2].data.page, 1);
}
for (const status of [401, 403, 429, 0, 500]) {
  const h = harness(); open(h); h.respond(h.requests[0], status);
  const expected = { 401: /sign in/i, 403: /seller/i, 429: /wait/i, 0: /unavailable/i, 500: /unavailable/i };
  assert.match(h.nodes.categoryRequestHistoryStatus.textContent, expected[status]);
  assert.equal(h.nodes.categoryRequestHistory.children.length, 0);
}
{
  const h = harness(); open(h); const oldHistory = h.requests[0]; submit(h, 'valid');
  h.respond(h.requests[1], 403); h.respond(oldHistory, 200, page([{ proposed_name: 'Stale private' }]));
  assert.equal(h.nodes.categoryRequestHistory.children.length, 0);
}
{
  const h = harness(); open(h); h.respond(h.requests[0], 200, page()); submit(h, 'valid');
  const oldPost = h.requests[1]; h.cookies.role = 'admin'; h.windowEvents.focus();
  h.respond(oldPost, 201, { data: { status: 'pending' } });
  assert.equal(h.nodes.categoryRequestMessage.textContent, '');
  assert.ok(h.controls.every((item) => item.classList.contains('d-none')));
  assert.equal(h.requests.length, 2);
}
{
  const h = harness(); open(h); h.respond(h.requests[0], 200, page([{ proposed_name: 'First seller private' }]));
  click(h, 'categoryRequestRefresh'); const old = h.requests[1];
  h.cookies.username = 'other-seller'; h.cookies.token = 'another-synthetic-token'; h.pollSession();
  assert.equal(h.nodes.categoryRequestHistory.children.length, 0);
  assert.ok(h.nodes.categoryRequestsPanel.classList.contains('d-none'));
  h.respond(old, 200, page([{ proposed_name: 'Old private' }]));
  assert.equal(h.nodes.categoryRequestHistory.children.length, 0);
  open(h); assert.equal(h.requests[2].headers.Authorization, 'Bearer another-synthetic-token');
  click(h, 'categoryRequestBack'); assert.equal(h.focused(), 'openMyCategoryRequests');
}

{
  const h = harness();
  submit(h, '');
  assert.equal(h.requests.length, 0);
  assert.equal(h.nodes.categoryRequestName.validationMessage, '');
  assert.equal(h.nodes.categoryRequestNameError.textContent, '');
  submit(h, '   ');
  h.nodes.categoryRequestName.value = '  Corrected   name  ';
  h.nodes.categoryRequestName.dispatch('input');
  assert.equal(h.nodes.categoryRequestName.validationMessage, '');
  h.nodes.categoryRequestForm.dispatch('submit');
  assert.deepEqual(JSON.parse(h.requests[0].data), { name: 'Corrected name', description: 'example' });
}
for (const action of ['change', 'reset', 'session']) {
  const h = harness(); submit(h, '   ');
  assert.match(h.nodes.categoryRequestName.validationMessage, /whitespace/);
  if (action === 'session') { h.cookies.username = 'another-seller'; h.pollSession(); }
  else if (action === 'reset') h.nodes.categoryRequestForm.reset();
  else h.nodes.categoryRequestName.dispatch('change');
  assert.equal(h.nodes.categoryRequestName.validationMessage, '');
  assert.equal(h.requests.length, 0);
}
const requestFormTag = html.match(/<form\b[^>]*id="categoryRequestForm"[^>]*>/s)[0];
assert.doesNotMatch(requestFormTag, /\bnovalidate\b/);
const nameTag = html.match(/<input\b[^>]*id="categoryRequestName"[^>]*>/s)[0];
assert.equal((nameTag.match(/\brequired\b/g) || []).length, 1);
assert.match(nameTag, /maxlength="120"/);
assert.match(html.match(/<textarea\b[^>]*id="categoryRequestDescription"[^>]*>/s)[0], /maxlength="1000"/);

assert.match(html, /assets\/js\/category-requests\.js/);
assert.ok(html.indexOf('id="categoryRequestForm"') < html.indexOf('id="productForm"'));
assert.ok(html.indexOf('id="categoryRequestForm"') < html.indexOf('id="editProductForm"'));
assert.match(html, /id="requestCategoryFromCreate"[^>]*type="button"|type="button"[^>]*id="requestCategoryFromCreate"/s);
assert.match(html, /id="requestCategoryFromEdit"[^>]*type="button"|type="button"[^>]*id="requestCategoryFromEdit"/s);
// Bootstrap's flex utility follows its hidden utility; the scoped, more specific
// override must apply only when the Product action bar also has d-none.
assert.ok(bootstrapCss.indexOf('.d-none{') >= 0 && bootstrapCss.indexOf('.d-none{') < bootstrapCss.indexOf('.d-flex{'));
assert.match(bootstrapCss, /\.d-none\{display:none!important\}/);
assert.match(bootstrapCss, /\.d-flex\{[^}]*display:flex!important/);
assert.match(html, /id="addProductSection"\s+class="[^"]*\bd-flex\b[^"]*\bd-none\b/);
assert.ok(html.indexOf('assets/css/bootstrap.min.css') < html.indexOf('assets/css/responsive-fixes.css'));
assert.match(responsiveCss, /#addProductSection\.d-none\s*\{\s*display:\s*none\s*!important\s*;\s*\}/);
assert.equal((responsiveCss.match(/#addProductSection\b/g) || []).length, 1);
console.log('PASS: offline category request script and markup scenarios');
