const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const source = fs.readFileSync(path.join(__dirname, "../assets/js/orderDetails.js"), "utf8");
const markup = fs.readFileSync(path.join(__dirname, "../orderDetails.html"), "utf8");

function order(id, date, status, amount, product, seller = 10, extra = {}) {
  const sellerName = seller === 10 ? "Fixture Seller A" : "Fixture Seller B";
  return {
    checkout_id: id,
    user_id: 101,
    user: {user_id: 101, username: "fixture-buyer"},
    created_date: date,
    created_at: date,
    updated_at: "2026-12-31T12:00:00Z",
    shipping_status: status,
    payment_status: status === "delivered" ? "paid" : "pending",
    total_amount: status === "cancelled" ? 0 : amount,
    items: [{
      checkout_item_id: id * 10 + seller,
      seller_id: seller, seller_name: sellerName,
      product_name: product, quantity: 1, price: amount, subtotal: amount,
      item_status: status === "cancelled" ? "cancelled" : "pending",
    }],
    seller_orders: [{
      seller_id: seller, seller_name: sellerName, shipping_status: status,
      seller_subtotal: status === "cancelled" ? 0 : amount,
      tracking_number: status === "shipped" ? "MOCK-TRACK-" + id : null,
    }],
    ...extra,
  };
}

const fixtures = [
  order(27, "2026-12-27", "packed", 195, "Fixture jacket"),
  order(31, "2026-12-23", "cancelled", 65, "Fixture shirt"),
  order(29, "2026-12-30", "pending", 650, "Fixture shirt"),
  order(25, "2026-12-25", "shipped", 5000, "Fixture shoes"),
  order(23, "2026-12-21", "delivered", 1300, "Fixture shirt"),
  order(99, "2026-12-31", "pending", 1, "Foreign fixture", 20),
];

// Execute the real browser JS, with DOM/event and HTTP mocks. No network or DB.
function setup(orders = fixtures, accountRole = "seller", options = {}) {
  const nodes = new Map();
  const handlers = new Map();
  const ready = [];
  const requests = [];
  const timers = [];
  const doc = {};
  const userId = options.userId ?? (accountRole === "user" ? 101 : 10);
  const cookies = {
    username: options.signedOut ? "" : userId === 20 ? "Fixture Seller B" : accountRole === "user" ? "fixture-buyer" : "Fixture Seller A",
    role: accountRole,
    token: options.signedOut ? "" : "mock-token",
    user_id: userId,
  };
  function node(selector) {
    if (!nodes.has(selector)) nodes.set(selector, {value: "", content: "", cards: [], props: {}, attrs: {}, data: {}, classes: new Set()});
    return nodes.get(selector);
  }
  function $(selector) {
    const name = selector === doc ? "document" : selector?.mockSelector ?? selector;
    const state = node(name);
    const api = {
      length: 1,
      val(value) { if (!arguments.length) return state.value; state.value = value; return api; },
      data(key, value) { if (arguments.length === 1) return state.data[key]; state.data[key] = value; return api; },
      attr(key, value) { if (arguments.length === 1) return state.attrs[key]; state.attrs[key] = value; return api; },
      empty() { state.cards = []; state.content = ""; return api; },
      append(value) { state.cards.push(value); return api; },
      html(value) { if (!arguments.length) return state.content; state.content = value; return api; },
      text(value) { state.content = value; return api; },
      show() { state.props.hidden = false; return api; },
      hide() { state.props.hidden = true; return api; },
      prop(key, value) { if (arguments.length === 1) return state.props[key]; state.props[key] = value; return api; },
      toggleClass(names, enabled) {
        for (const n of names.split(" ")) {
          if (enabled) state.classes.add(n); else state.classes.delete(n);
        }
        return api;
      },
      addClass(names) { return api.toggleClass(names, true); },
      removeClass(names) { return api.toggleClass(names, false); },
      ready(fn) { ready.push(fn); return api; },
      off() { return api; },
      ajaxStart() { return api; },
      ajaxComplete() { return api; },
      click(fn) { return api.on("click", fn); },
      modal(value) { state.modal = value; return api; },
      on(event, selector, fn) {
        if (typeof selector === "function") { fn = selector; selector = name; }
        handlers.set(event + ":" + selector, fn);
        return api;
      },
    };
    return api;
  }
  $.cookie = key => cookies[key];
  $.ajax = request => {
    const endpoint = new URL(request.url).pathname;
    assert.equal(request.headers.Authorization, "Bearer mock-token");
    requests.push([endpoint, request.method || request.type || "GET"]);
    if (endpoint === "/api/checkout/all") request.success(structuredClone(orders));
    else if (endpoint === "/api/checkout/orders") request.success({data: structuredClone(orders)});
    else if (endpoint.startsWith("/api/getAccount_username/")) request.success({user_id: userId});
    else if (endpoint === "/api/cart") request.success({count: 0});
    else throw new Error("Unexpected request: " + endpoint);
  };
  node("#sellerOrderSort").value = "newest";
  node("#customerOrderSort").value = "newest";
  node("#statusFilter").value = "all";
  const context = vm.createContext({
    window: {APP_CONFIG: {API_BASE_URL: "http://mock.invalid"}, location: {search: options.search || ""}, matchMedia: () => ({matches: false})},
    document: doc, $, URLSearchParams, console: {log() {}, error() {}},
    setTimeout: fn => timers.push(fn),
  });
  vm.runInContext(source, context);
  const run = expression => vm.runInContext(expression, context);
  assert.equal(ready.length, 1);
  ready[0]();
  const emit = (event, registeredSelector, target = registeredSelector) => {
    const handler = handlers.get(event + ":" + registeredSelector);
    assert.equal(typeof handler, "function", event + ":" + registeredSelector);
    handler.call({mockSelector: target}, {preventDefault() {}});
  };
  const choose = mode => {
    node("#sellerOrderSort").value = mode;
    emit("change", "#sellerOrderSort");
  };
  const status = (value, summary = false) => {
    const target = summary ? "summary-button" : "status-button";
    node(target).data[summary ? "order-filter" : "status"] = value;
    emit("click", ".admin-order-filter, .order-summary-card", target);
  };
  const search = value => {
    node("#adminOrderSearch").value = value;
    emit("input keyup search change", "#adminOrderSearch");
  };
  const date = value => {
    node("#adminDateFilter").value = value;
    emit("change", "#adminDateFilter");
  };
  const cards = () => node("#adminOrderCards").cards.map(html => ({
    id: Number(html.match(/Order #(\d+)/)[1]),
    total: Number(html.match(/<span>Total<\/span>\s*<strong>₱([^<]+)/)?.[1]),
    html,
  }));
  const ids = () => cards().map(c => c.id);
  return {node, run, emit, choose, status, search, date, cards, ids, requests, timers};
}

function orderRequests(h) {
  return h.requests.filter(([url]) => url.startsWith("/api/checkout/"));
}

test("seller-only native control defaults hidden/disabled in markup, enabled for seller sales", () => {
  assert.match(markup, /id="sellerOrderSortControl"[^>]*\bhidden>/);
  assert.match(markup, /<label for="sellerOrderSort"[^>]*>Sort by<\/label>/);
  assert.match(markup, /<select id="sellerOrderSort"[^>]*\bdisabled>/);
  assert.match(markup, /<option value="newest" selected>Newest First<\/option>/);
  for (const mode of ["oldest", "amount-asc", "amount-desc"]) {
    assert.match(markup, new RegExp('<option value="' + mode + '">'));
  }
  const h = setup();
  assert.equal(h.node("#sellerOrderSortControl").props.hidden, false);
  assert.equal(h.node("#sellerOrderSort").props.disabled, false);
  assert.equal(h.node("#customerOrderSort").props.disabled, true);
  assert.equal(h.node("#managementOrderToolbar").classes.has("flex-wrap"), true);
  assert.deepEqual(orderRequests(h), [["/api/checkout/all", "GET"]]);
});

test("newest and oldest order by creation dates, not ID or update time", () => {
  const h = setup();
  assert.deepEqual(h.ids(), [29, 27, 25, 31, 23]);
  h.choose("oldest");
  assert.deepEqual(h.ids(), [23, 31, 25, 27, 29]);
  h.choose("newest");
  assert.deepEqual(h.ids(), [29, 27, 25, 31, 23]);
  h.choose("invalid");
  assert.deepEqual(h.ids(), [29, 27, 25, 31, 23]);
});

test("both amount directions use numeric displayed amounts including cancelled originals", () => {
  const h = setup();
  h.choose("amount-asc");
  assert.deepEqual(h.ids(), [31, 27, 29, 23, 25]);
  assert.deepEqual(h.cards().map(c => c.total), [65, 195, 650, 1300, 5000]);
  h.choose("amount-desc");
  assert.deepEqual(h.ids(), [25, 23, 29, 27, 31]);
  assert.deepEqual(h.cards().map(c => c.total), [5000, 1300, 650, 195, 65]);
  assert.equal(h.run("globalOrders.find(o => o.checkout_id === 31).total_amount"), 0);
});

test("status tabs and summary cards retain sorting, all status totals stay stable", () => {
  const h = setup();
  h.choose("amount-asc");
  for (const [key,id] of [["pending",29],["packed",27],["shipped",25],["delivered",23],["cancelled",31]]) {
    h.status(key);
    assert.deepEqual(h.ids(), [id]);
    assert.equal(h.node("#sellerOrderSort").value, "amount-asc");
  }
  h.status("all", true);
  assert.deepEqual(h.ids(), [31, 27, 29, 23, 25]);
  assert.equal(h.node("#totalOrdersCount").content, 5);
  for (const key of ["pending", "packed", "shipped", "delivered", "cancelled"]) {
    assert.equal(h.node("#" + key + "OrdersCount").content, 1);
  }
});

test("product, customer, order ID and tracking searches preserve numeric sort", () => {
  const h = setup();
  h.choose("amount-desc");
  h.search("SHIRT");
  assert.deepEqual(h.ids(), [23, 29, 31]);
  h.search("fixture-buyer");
  assert.deepEqual(h.ids(), [25, 23, 29, 27, 31]);
  h.search("order #27");
  assert.deepEqual(h.ids(), [27]);
  h.search("mock-track-25");
  assert.deepEqual(h.ids(), [25]);
  h.search("");
  assert.deepEqual(h.ids(), [25, 23, 29, 27, 31]);
});

test("exact date filter and clearing leave selected sort applied", () => {
  const h = setup();
  h.choose("oldest");
  h.date("2026-12-25");
  assert.deepEqual(h.ids(), [25]);
  h.date("2026-12-22");
  assert.deepEqual(h.ids(), []);
  assert.match(h.node("#adminOrderCards").content, /No orders found/);
  h.date("");
  assert.deepEqual(h.ids(), [23, 31, 25, 27, 29]);
});

test("combined search/status/date/sort with matching and empty results", () => {
  const sameDay = order(32, "2026-12-30", "pending", 50, "Fixture shirt");
  const h = setup([...fixtures, sameDay]);
  h.choose("amount-asc");
  h.search("shirt");
  h.status("pending");
  h.date("2026-12-30");
  assert.deepEqual(h.ids(), [32, 29]);
  h.choose("amount-desc");
  assert.deepEqual(h.ids(), [29, 32]);
  h.search("jacket");
  assert.deepEqual(h.ids(), []);
  assert.match(h.node("#adminOrderCards").content, /No orders found/);
  h.search("");
  h.status("all");
  h.date("");
  assert.deepEqual(h.ids(), [25, 23, 29, 27, 31, 32]);
});

test("multi-seller transactions sort only seller's visible share, including zero", () => {
  const multi = order(40, "2026-12-28", "pending", 20, "Fixture A share");
  const foreign = order(40, "2026-12-28", "packed", 5000, "Fixture B share", 20);
  multi.items.push(...foreign.items);
  multi.seller_orders.push(...foreign.seller_orders);
  multi.total_amount = 5020;
  const zero = order(41, "2026-12-29", "pending", 0, "Fixture zero");
  const foreignZero = order(41, "2026-12-29", "packed", 4000, "Fixture B second", 20);
  zero.items.push(...foreignZero.items);
  zero.seller_orders.push(...foreignZero.seller_orders);
  zero.total_amount = 4000;
  const single = order(42, "2026-12-27", "pending", 100, "Fixture single");
  // Normal seller endpoint returns only scoped items/shipments and retains parent total.
  const scopedToA = [multi, zero].map(o => ({...o, items:o.items.filter(i => i.seller_id === 10), seller_orders:o.seller_orders.filter(i => i.seller_id === 10)}));
  for (const orders of [[multi, zero, single], [...scopedToA, single]]) {
    const h = setup(orders);
    h.choose("amount-asc");
    assert.deepEqual(h.cards().map(c => [c.id,c.total]), [[41,0],[40,20],[42,100]]);
    assert.doesNotMatch(h.cards().map(c => c.html).join(""), /Fixture B share|Fixture B second|5020\.00|4000\.00/);
    h.choose("amount-desc");
    assert.deepEqual(h.cards().map(c => [c.id,c.total]), [[42,100],[40,20],[41,0]]);
  }
  const other = setup([multi, zero, single], "seller", {userId:20});
  other.choose("amount-asc");
  assert.deepEqual(other.cards().map(c=>[c.id,c.total]), [[41,4000],[40,5000]]);
  assert.doesNotMatch(other.cards().map(c => c.html).join(""), /Fixture A share|Fixture zero|Fixture single/);
});

test("empty orders and another seller's transactions never produce local sales cards", () => {
  const empty = setup([]);
  empty.choose("amount-desc");
  assert.deepEqual(empty.ids(), []);
  assert.match(empty.node("#adminOrderCards").content, /No orders found/);
  const other = setup(fixtures, "seller", {userId:20});
  other.choose("oldest");
  assert.deepEqual(other.ids(), [99]);
  assert.equal(other.node("#totalOrdersCount").content, 1);
});

test("sorting/filtering and repeat renders cause no extra API call or mutation", () => {
  const h = setup();
  const before = h.run("JSON.stringify(globalOrders)");
  const requestsBefore = structuredClone(h.requests);
  for (const mode of ["oldest", "newest", "amount-asc", "amount-desc"]) {
    h.choose(mode);
    h.search("shirt");
    h.status("pending", true);
    h.date("2026-12-30");
    h.search("");
    h.status("all");
    h.date("");
  }
  assert.equal(h.run("JSON.stringify(globalOrders)"), before);
  assert.deepEqual(h.requests, requestsBefore);
});

test("seller sort cannot be enabled by admin, customer, unknown or signed-out events", () => {
  for (const [role, options] of [["admin",{}],["user",{}],["guest",{}],["seller",{signedOut:true}]]) {
    const h = setup(fixtures, role, options);
    assert.equal(h.node("#sellerOrderSortControl").props.hidden, true);
    assert.equal(h.node("#sellerOrderSort").props.disabled, true);
    assert.equal(h.node("#managementOrderToolbar").classes.has("flex-wrap"), false);
    const before = h.ids();
    h.choose("amount-desc");
    assert.deepEqual(h.ids(), before);
    if (role === "admin") {
      assert.deepEqual(before, fixtures.map(o=>o.checkout_id));
      assert.deepEqual(orderRequests(h), [["/api/checkout/all","GET"]]);
    } else if (role === "user") {
      assert.equal(h.node("#customerOrderSort").props.disabled, false);
      assert.deepEqual(orderRequests(h), [["/api/checkout/orders","GET"]]);
    } else {
      assert.deepEqual(orderRequests(h), []);
    }
  }
});

test("same-day IDs and amount ties deterministic; missing creation dates remain last", () => {
  const newerId = order(50, "2026-12-30", "pending", 50, "Tie test");
  const olderId = order(49, "2026-12-30", "pending", 50, "Tie test");
  const earlierDay = order(60, "2026-12-29", "pending", 50, "Tie test");
  const missing = order(99, null, "pending", 50, "Missing date");
  const h = setup([olderId, missing, earlierDay, newerId]);
  assert.deepEqual(h.ids(), [50,49,60,99]);
  h.choose("oldest");
  assert.deepEqual(h.ids(), [60,49,50,99]);
  h.choose("amount-asc");
  assert.deepEqual(h.ids(), [50,49,60,99]);
  h.choose("amount-desc");
  assert.deepEqual(h.ids(), [50,49,60,99]);
  assert.equal(h.run('getTransactionSortDate({created_date:"2026-02-30",updated_at:"2026-12-30"})'), "");
});

test("View and Update Status dispatch the sorted card's own order/seller/status; final remains locked", () => {
  const h = setup();
  h.choose("amount-asc");
  const final = h.cards().find(c=>c.id === 31).html;
  assert.match(final, /btn-view-order/);
  assert.match(final, /disabled>\s*<i class="fas fa-lock"><\/i> Final/);
  assert.doesNotMatch(final, /btn-update-status/);
  const editable = h.cards().find(c=>c.id === 29).html;
  h.run("var called = []; loadOrderDetails = (...args)=>called.push(args); openStatusModal = (...args)=>called.push(args)");
  for (const [button,registered] of [["btn-view-order", ".btn-view-order, [data-target='#orderDetailsModal']"], ["btn-update-status", ".btn-update-status"]]) {
    const tag = editable.match(new RegExp('<button[^>]*' + button + '[^>]*>'))[0];
    for (const attr of tag.matchAll(/(data-[\w-]+)="([^"]*)"/g)) {
      h.node(button).attrs[attr[1]] = attr[2];
    }
    h.emit("click",registered,button);
  }
  assert.deepEqual(JSON.parse(h.run("JSON.stringify(called)")), [["29","10","Fixture Seller A","pending"],["29","pending","10"]]);
  assert.deepEqual(orderRequests(h), [["/api/checkout/all","GET"]]);
});
