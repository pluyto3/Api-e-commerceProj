// Exercises the actual single-product.js handlers with DOM and AJAX mocks.
// No network, API, database or customer data is used.
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const { test } = require("node:test");
const vm = require("node:vm");

const markup = readFileSync(join(__dirname, "../single-product.html"), "utf8");
const script = readFileSync(join(__dirname, "../assets/js/single-product.js"), "utf8");
const api = "http://127.0.0.1:8000";
const content = ["#product-main-card", "#product-details-card", "#product-related-section"];
const purchase = [".product-add-to-cart-btn", ".product-buy-now-btn"];
const controls = [...purchase, "#quantity-decrease", "#quantity-increase", "#product-quantity-input"];

function tag(selector) {
  const tags = markup.match(/<(?:div|section|a|button|input|h1|p|strong|span|i)\b[^>]*>/g) || [];
  if (selector.startsWith("#")) {
    return tags.find((item) => item.includes(`id="${selector.slice(1)}"`)) || "";
  }
  if (selector.startsWith(".")) {
    return tags.find((item) =>
      (item.match(/\bclass="([^"]*)"/)?.[1] || "").split(/\s+/).includes(selector.slice(1)),
    ) || "";
  }
  return "";
}

function page(search = "?id=27", cookies = { username: "synthetic-buyer", token: "mock-only", role: "customer" }) {
  const requests = [];
  const elements = new Map();
  const alerts = [];
  const document = {};
  let ready;

  function element(selector) {
    if (!elements.has(selector)) {
      const initial = typeof selector === "string" ? tag(selector) : "";
      const attrs = Object.fromEntries([...initial.matchAll(/([\w-]+)="([^"]*)"/g)].map((m) => [m[1], m[2]]));
      const classes = new Set((attrs.class || "").split(/\s+/).filter(Boolean));
      const item = {
        selector, classes, attrs, handlers: {}, textValue: "", htmlValue: "",
        value: attrs.value ?? "",
        properties: { hidden: /\bhidden(?=\s|>)/.test(initial), disabled: /\bdisabled(?=\s|>|\/)/.test(initial) },
        ready(fn) { ready = fn; return this; },
        ajaxStart() { return this; },
        ajaxComplete() { return this; },
        on(events, fn) {
          for (const event of events.split(/\s+/)) this.handlers[event] = fn;
          return this;
        },
        off(event) { delete this.handlers[event]; return this; },
        click(fn) { this.handlers.click = fn; return this; },
        show() { return this; },
        hide() { return this; },
        text(value) {
          if (!arguments.length) return this.textValue;
          this.textValue = String(value); return this;
        },
        html(value) {
          if (!arguments.length) return this.htmlValue;
          this.htmlValue = String(value); return this;
        },
        val(value) {
          if (!arguments.length) return this.value;
          this.value = String(value); return this;
        },
        prop(key, value) {
          if (arguments.length === 1) return this.properties[key];
          this.properties[key] = value; return this;
        },
        attr(key, value) {
          if (arguments.length === 1) return this.attrs[key];
          this.attrs[key] = String(value); return this;
        },
        addClass(names) {
          for (const name of names.split(/\s+/)) classes.add(name);
          return this;
        },
        removeClass(names) {
          for (const name of names.split(/\s+/)) classes.delete(name);
          return this;
        },
        toggleClass(name, state) {
          return state ? this.addClass(name) : this.removeClass(name);
        },
      };
      elements.set(selector, item);
    }
    return elements.get(selector);
  }

  function $(selector) {
    if (typeof selector === "object" && selector !== document) return selector;
    if (typeof selector === "string" && selector.includes(",")) {
      const group = {};
      for (const method of ["prop", "text", "show", "hide", "toggleClass", "addClass", "removeClass"]) {
        group[method] = (...args) => {
          for (const part of selector.split(/,\s*/)) element(part)[method](...args);
          return group;
        };
      }
      return group;
    }
    return element(selector);
  }
  $.cookie = (name) => cookies[name];
  $.ajax = (request) => requests.push(request);
  const location = { search, href: "single-product.html" };
  vm.runInNewContext(script, {
    window: { APP_CONFIG: { API_BASE_URL: api }, location },
    document, URLSearchParams, $, console: { log() {}, error() {} },
    Swal: { fire(...args) { alerts.push(args); return Promise.resolve({ isConfirmed: false }); } },
  });
  ready();

  return {
    $, requests, alerts, location,
    request: () => requests.find((r) => /\/api\/products\/[^?]+\?scope=public$/.test(r.url)),
    related: () => requests.filter((r) => r.url.includes("/related?")),
    writes: () => requests.filter((r) => (r.method || r.type) === "POST"),
    fire(selector, event) { const el = $(selector); el.handlers[event]?.call(el); },
  };
}

const product = {
  product_id: 27, product_name: "Synthetic Sneaker", product_price: 5000,
  stock_quantity: 8, status: "active", approval_status: "approved",
  category: "Shoes", brand: "Test Brand", seller: { user_id: 3, username: "synthetic-seller" },
  product_description: "Test fixture", sold: 2, image: "",
};

function assertHidden(p, selectors) {
  for (const selector of selectors) {
    assert.equal(p.$(selector).prop("hidden"), true, selector);
    assert.ok(p.$(selector).classes.has("d-none"), selector);
  }
}

function assertUnavailable(p, title) {
  assertHidden(p, content);
  assert.equal(p.$("#product-page-state").prop("hidden"), false);
  assert.ok(!p.$("#product-page-state").classes.has("d-none"));
  assert.equal(p.$("#product-state-title").text(), title);
  assert.equal(p.$("#product-state-back").prop("hidden"), false);
  assert.ok(!p.$("#product-state-back").classes.has("d-none"));
  assert.equal(p.$("#product-state-back").attr("href"), "shop.html");
  assert.ok(!p.$("#product-state-icon").classes.has("fa-spin"));
  assert.equal(p.$("#product-quantity-input").val(), "0");
  for (const selector of controls) assert.equal(p.$(selector).prop("disabled"), true, selector);
  for (const selector of purchase) p.fire(selector, "click");
  assert.equal(p.writes().length, 0);
  assert.equal(p.related().length, 0);
  assert.equal(p.location.href, "single-product.html");
}

test("HTML starts with loading state, hidden product content and all purchase controls disabled", () => {
  for (const selector of [...content, "#product-state-back"]) {
    assert.ok(tag(selector), selector);
    assert.match(tag(selector), /\bhidden(?=\s|>)/);
    assert.match(tag(selector), /\bd-none\b/);
  }
  for (const selector of controls) {
    assert.ok(tag(selector), selector);
    assert.match(tag(selector), /\bdisabled(?=\s|>|\/)/);
  }
  assert.match(markup, /id="product-state-title"[^>]*>Loading product\.\.\./);
  assert.doesNotMatch(markup, /id="stock-status"[^>]*>In Stock/);
  assert.match(tag("#product-state-back"), /href="shop\.html"/);
});

test("pending request cannot enable purchase or quantity controls", () => {
  const p = page();
  assertHidden(p, content);
  assert.equal(p.$("#product-page-state").prop("hidden"), false);
  for (const selector of controls) assert.equal(p.$(selector).prop("disabled"), true);
  const r = p.request();
  assert.equal(r.url, api + "/api/products/27?scope=public");
  assert.equal(r.dataType, "json");
  assert.equal(r.timeout, 15000);
  for (const selector of purchase) p.fire(selector, "click");
  assert.equal(p.writes().length, 0);
  assert.equal(p.related().length, 0);
});

test("404 displays Product Unavailable and never exposes active purchase controls", () => {
  const p = page();
  p.request().error({ status: 404 });
  assertUnavailable(p, "Product Unavailable");
});

test("network failure, timeout and server errors display a retry message", () => {
  for (const status of [0, 401, 500, 503]) {
    const p = page();
    p.request().error({ status });
    assertUnavailable(p, "Unable to Load Product");
    assert.match(p.$("#product-state-message").text(), /refresh/);
  }
});

test("missing and invalid product IDs make no product request and preserve navbar initialization", () => {
  for (const query of ["", "?id=", "?id=0", "?id=-1", "?id=1x", "?id=1%2F2"]) {
    const p = page(query);
    assert.equal(p.request(), undefined);
    assertUnavailable(p, "Product Unavailable");
    assert.ok(p.requests.some((r) => r.url === api + "/api/cart" && r.method === "GET"));
    assert.ok(p.$("#logout").handlers.click);
  }
});

test("empty, malformed or mismatched success responses fail closed", () => {
  const malformed = [
    null, {}, [], { product: [] }, { message: "not found" },
    { product: { ...product, product_id: 99 } },
    { product: { ...product, product_id: { toString: null } } },
    { product: { ...product, product_name: "" } },
    { product: { ...product, stock_quantity: -1 } },
    { product: { ...product, stock_quantity: 3.5 } },
    { product: { ...product, stock_quantity: "n/a" } },
    { product: { ...product, product_price: null } },
    { product: { ...product, status: null } },
    { product: { ...product, approval_status: undefined } },
  ];
  for (const data of malformed) {
    const p = page();
    p.request().success(data);
    assertUnavailable(p, "Unable to Load Product");
  }
});

test("approved in-stock success displays original product and retains quantity boundaries", () => {
  const p = page();
  p.request().success({ product });
  assertHidden(p, ["#product-page-state"]);
  for (const selector of content) {
    assert.equal(p.$(selector).prop("hidden"), false);
    assert.ok(!p.$(selector).classes.has("d-none"));
  }
  assert.equal(p.$("#product-name").text(), product.product_name);
  assert.equal(p.$("#stock-status").text(), "In Stock");
  assert.equal(p.$("#product-stock").text(), "8 pieces available");
  assert.equal(p.$("#product-price").text(), "₱5,000.00");
  for (const selector of purchase) assert.equal(p.$(selector).prop("disabled"), false);
  const input = p.$("#product-quantity-input");
  assert.equal(input.val(), "1");
  assert.equal(input.attr("max"), "8");
  assert.equal(p.$("#quantity-decrease").prop("disabled"), true);
  assert.equal(p.$("#quantity-increase").prop("disabled"), false);
  input.val(9);
  p.fire("#product-quantity-input", "change");
  assert.equal(input.val(), "8");
  assert.equal(p.$("#quantity-increase").prop("disabled"), true);
  input.val(0);
  p.fire("#product-quantity-input", "input");
  assert.equal(input.val(), "1");
  assert.equal(p.$("#quantity-decrease").prop("disabled"), true);
  assert.equal(p.related().length, 1);
});

test("existing direct and array response formats, nullable-free numeric strings and aliases remain accepted", () => {
  for (const response of [
    product, { data: [product] }, { product: [product] },
    { data: {
      ...product, product_id: undefined, id: "27",
      product_name: undefined, name: product.product_name,
      product_price: undefined, price: "0",
      stock_quantity: undefined, stock: "8",
    } },
  ]) {
    const p = page();
    p.request().success(response);
    assert.equal(p.$("#product-main-card").prop("hidden"), false);
    assert.equal(p.$(".product-add-to-cart-btn").prop("disabled"), false);
  }
});

test("valid zero-stock, inactive or pending response never allows purchasing", () => {
  for (const invalid of [
    { stock_quantity: 0 }, { status: "inactive" }, { approval_status: "pending" },
  ]) {
    const p = page();
    p.request().success({ product: { ...product, ...invalid } });
    assert.equal(p.$("#product-main-card").prop("hidden"), false);
    assert.equal(p.$("#stock-status").text(), "Out of Stock");
    for (const selector of controls) assert.equal(p.$(selector).prop("disabled"), true);
    for (const selector of purchase) p.fire(selector, "click");
    assert.equal(p.writes().length, 0);
  }
});

test("normal Add to Cart and Buy Now keep the existing request contract", () => {
  const add = page();
  add.request().success({ product });
  add.$("#product-quantity-input").val(2);
  add.fire(".product-add-to-cart-btn", "click");
  assert.equal(add.writes().length, 1);
  assert.equal(add.writes()[0].url, api + "/api/cart");
  assert.deepEqual(JSON.parse(add.writes()[0].data), { product_id: "27", quantity: "2" });

  const buy = page();
  buy.request().success({ product });
  buy.$("#product-quantity-input").val(3);
  buy.fire(".product-buy-now-btn", "click");
  const lookup = buy.requests.filter((r) => r.url === api + "/api/cart" && r.method === "GET").at(-1);
  lookup.success({ cart: [] });
  assert.equal(buy.writes().length, 1);
  assert.deepEqual(JSON.parse(buy.writes()[0].data), { product_id: "27", quantity: 3 });
});

test("seller still cannot add or buy their own available product", () => {
  const p = page("?id=27", { username: "synthetic-seller", token: "mock-only", role: "seller", user_id: "3" });
  p.request().success({ product });
  for (const selector of purchase) p.fire(selector, "click");
  assert.equal(p.writes().length, 0);
  assert.equal(p.alerts.length, 2);
  assert.match(p.alerts[0][1], /own product/);
});
