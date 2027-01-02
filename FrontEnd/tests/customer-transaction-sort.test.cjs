const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const source = fs.readFileSync(path.join(__dirname, "../assets/js/orderDetails.js"), "utf8");
const markup = fs.readFileSync(path.join(__dirname, "../orderDetails.html"), "utf8");

function order(id, date, status, seller, productName, subtotal, extra = {}) {
  const sellerId = seller === "Seller A" ? 10 : 20;
  return {
    checkout_id: id,
    user_id: 101,
    created_date: date,
    created_at: date,
    updated_at: "2026-12-31T12:00:00Z",
    shipping_status: status,
    payment_status: status === "cancelled" ? "cancelled" : status === "delivered" ? "paid" : "pending",
    total_amount: status === "cancelled" ? 0 : subtotal,
    items: [{
      checkout_item_id: id * 10,
      product_id: 100 + id,
      seller_id: sellerId,
      seller_name: seller,
      product_name: productName,
      quantity: 1,
      price: subtotal,
      subtotal,
      item_status: status === "cancelled" ? "cancelled" : "pending",
    }],
    seller_orders: [{
      seller_id: sellerId,
      seller_name: seller,
      shipping_status: status,
      seller_subtotal: status === "cancelled" ? 0 : subtotal,
      tracking_number: ["shipped", "delivered"].includes(status) ? "MOCK-TRACK-" + id : null,
    }],
    ...extra,
  };
}

const fixtures = [
  order(27, "2026-12-27", "packed", "Seller B", "Fixture jacket", 195),
  order(26, "2026-12-23", "cancelled", "Seller B", "Fixture jacket", 65),
  order(25, "2026-12-30", "pending", "Seller A", "Fixture shirt", 650),
  order(24, "2026-12-25", "shipped", "Seller A", "Fixture shoes", 5000),
  order(23, "2026-12-21", "delivered", "Seller A", "Fixture shirt", 1300),
];

function setup(orders = fixtures, accountRole = "user", options = {}) {
  const nodes = new Map();
  const handlers = new Map();
  const doc = {};
  const readied = [];
  const requests = [];
  const pendingTimers = [];
  const cookies = {
    username: options.username || "fixture-buyer",
    token: "mock-token",
    role: accountRole,
    user_id: options.userId || 101,
  };
  if (options.signedOut) {
    cookies.username = "";
    cookies.token = "";
  }

  function node(selector) {
    if (!nodes.has(selector)) {
      nodes.set(selector, {
        value: "", content: "", cards: [], props: {}, classes: new Set(),
      });
    }
    return nodes.get(selector);
  }

  function $(selector) {
    const name = selector === doc ? "document" : selector;
    const state = node(name);
    const api = {
      length: 1,
      val(value) { if (arguments.length) { state.value = value; return api; } return state.value; },
      data(key) { return key === "status" ? state.value : undefined; },
      empty() { state.cards = []; state.content = ""; return api; },
      append(value) { state.cards.push(value); return api; },
      html(value) { if (!arguments.length) return state.content; state.content = value; return api; },
      text(value) { state.content = value; return api; },
      show() { state.props.hidden = false; return api; },
      hide() { state.props.hidden = true; return api; },
      prop(key, value) { if (arguments.length === 1) return state.props[key]; state.props[key] = value; return api; },
      toggleClass(names, enabled) {
        for (const value of names.split(" ")) {
          if (enabled) state.classes.add(value); else state.classes.delete(value);
        }
        return api;
      },
      addClass(names) {
        const status = typeof name === "string" && name.match(/^\.order-status-tabs \.nav-link\[data-status="([^"]+)"\]$/);
        if (status && names.split(" ").includes("active")) {
          node(".order-status-tabs .nav-link.active").value = status[1];
        }
        return api.toggleClass(names, true);
      },
      removeClass(names) { return api.toggleClass(names, false); },
      ready(fn) { readied.push(fn); return api; },
      off() { return api; },
      ajaxStart() { return api; },
      ajaxComplete() { return api; },
      click(fn) { return api.on("click", fn); },
      modal(value) { state.modal = value; return api; },
      on(event, selector, fn) {
        if (typeof selector === "function") fn = selector;
        handlers.set(event + ":" + (typeof selector === "string" ? selector : name), fn);
        return api;
      },
    };
    return api;
  }

  $.cookie = (key) => cookies[key];
  $.ajax = () => { throw new Error("Sorting/filtering must not send requests"); };
  node("#customerOrderSort").value = "newest";
  node(".order-status-tabs .nav-link.active").value = "all";

  const context = vm.createContext({
    window: {
      APP_CONFIG: { API_BASE_URL: "http://mock.invalid" },
      location: { search: options.search || "" },
      matchMedia: () => ({ matches: false }),
    },
    document: doc, $, console: { log() {}, error: console.error }, URLSearchParams,
    setTimeout: (fn) => { pendingTimers.push(fn); },
    testOrders: structuredClone(orders),
  });
  vm.runInContext(source, context);
  const run = (expression) => vm.runInContext(expression, context);
  run("load_user(); globalOrders = filterOrdersForCurrentRole(testOrders);");
  const startup = () => {
    // Run the actual registered page-ready callback with synthetic API replies.
    $.ajax = (request) => {
      const endpoint = new URL(request.url).pathname;
      requests.push([endpoint, request.method || request.type || "GET"]);
      assert.equal(request.headers.Authorization, "Bearer mock-token");
      if (endpoint === "/api/checkout/all") request.success(structuredClone(orders));
      else if (endpoint === "/api/checkout/orders") request.success({ data: structuredClone(orders) });
      else if (endpoint.startsWith("/api/getAccount_username/")) {
        request.success({user_id: cookies.user_id});
      } else if (endpoint === "/api/cart") request.success({count: 0});
      else throw new Error("Unexpected AJAX endpoint: " + endpoint);
    };
    assert.equal(readied.length, 1);
    readied[0]();
  };
  const managementIds = () => node("#adminOrderCards").cards.map(html => Number(html.match(/Order #(\d+)/)[1]));
  const render = () => run("renderUserOrders()");
  const choose = (mode) => {
    node("#customerOrderSort").value = mode;
    handlers.get("change:#customerOrderSort")();
  };
  const cards = () => node("#userOrderListCards").cards.map((html) => ({
    id: Number(html.match(/Order #(\d+) •/)[1]),
    amount: Number(html.match(/order-card-total">₱([^<]+)/)[1]),
    seller: html.match(/order-card-title">([^<]+)/)[1],
    html,
  }));
  const ids = () => cards().map((card) => card.id);
  return { run, node, render, choose, cards, ids, handlers, context, readied, startup, requests, managementIds, pendingTimers };
}

test("customer-only accessible native dropdown is initially hidden, disabled and newest selected", () => {
  assert.match(markup, /id="customerOrderSortControl"[\s\S]*?\bhidden>/);
  assert.match(markup, /<label for="customerOrderSort"[^>]*>Sort by<\/label>/);
  assert.match(markup, /<select id="customerOrderSort"[^>]*\bdisabled>/);
  assert.match(markup, /<option value="newest" selected>Newest First<\/option>/);
  for (const value of ["oldest", "amount-asc", "amount-desc"]) {
    assert.match(markup, new RegExp('<option value="' + value + '">'));
  }
  const h = setup();
  assert.equal(h.node("#customerOrderSortControl").props.hidden, false);
  assert.equal(h.node("#customerOrderSort").props.disabled, false);
  assert.equal(h.node("#userOrderFilters").classes.has("flex-wrap"), true);
});

test("default newest uses creation dates, not descending IDs or updated dates", () => {
  const h = setup();
  h.render();
  assert.deepEqual(h.ids(), [25, 27, 24, 26, 23]);
  assert.deepEqual(Array.from(h.run("globalOrders.map(o => o.checkout_id)")), [27, 26, 25, 24, 23]);
  h.choose("unexpected-value");
  assert.deepEqual(h.ids(), [25, 27, 24, 26, 23]);
});

test("oldest selection and returning to newest render without AJAX or data mutation", () => {
  const h = setup();
  h.choose("oldest");
  assert.deepEqual(h.ids(), [23, 26, 24, 27, 25]);
  assert.equal(h.node("#customerOrderSort").value, "oldest");
  h.choose("newest");
  assert.deepEqual(h.ids(), [25, 27, 24, 26, 23]);
  assert.deepEqual(JSON.parse(h.run("JSON.stringify(globalOrders)")), fixtures);
});

test("both amount orders use numeric displayed values including cancelled original amount", () => {
  const h = setup();
  h.choose("amount-asc");
  assert.deepEqual(h.ids(), [26, 27, 25, 23, 24]);
  assert.deepEqual(h.cards().map(c => c.amount), [65, 195, 650, 1300, 5000]);
  h.choose("amount-desc");
  assert.deepEqual(h.ids(), [24, 23, 25, 27, 26]);
  assert.deepEqual(h.cards().map(c => c.amount), [5000, 1300, 650, 195, 65]);
  assert.equal(h.run("globalOrders.find(o => o.checkout_id === 26).total_amount"), 0);
});

test("multi-seller checkout amount sorting uses individual visible seller cards", () => {
  const multi = order(30, "2026-12-28", "pending", "Seller A", "Multi A", 20);
  const second = order(30, "2026-12-28", "packed", "Seller B", "Multi B", 300);
  multi.items.push(...second.items.map(item => ({...item, checkout_item_id: 301})));
  multi.seller_orders.push(...second.seller_orders);
  multi.total_amount = 320;
  const h = setup([multi, order(29, "2026-12-27", "pending", "Seller A", "Single", 100)]);
  h.choose("amount-asc");
  assert.deepEqual(h.cards().map(c => [c.id, c.seller, c.amount]), [[30, "Seller A", 20], [29, "Seller A", 100], [30, "Seller B", 300]]);
  h.choose("amount-desc");
  assert.deepEqual(h.cards().map(c => c.amount), [300, 100, 20]);
  h.node("#userSellerFilter").value = "Seller A";
  h.render();
  assert.deepEqual(h.cards().map(c => c.amount), [100, 20]);
});

test("combined seller, status, date and product search preserve the selected sorting", () => {
  const h = setup();
  h.choose("amount-asc");
  h.node("#userSellerFilter").value = "Seller A";
  h.render();
  assert.deepEqual(h.ids(), [25, 23, 24]);
  h.node("#userOrderSearch").value = "fixture shirt";
  h.handlers.get("input keyup search change:#userOrderSearch")();
  assert.deepEqual(h.ids(), [25, 23]);
  h.node(".order-status-tabs .nav-link.active").value = "delivered";
  h.render();
  assert.deepEqual(h.ids(), [23]);
  h.node("#userDateFilter").value = "2026-12-30";
  h.render();
  assert.match(h.node("#userOrderListCards").content, /No matching orders found/);
  h.node("#userDateFilter").value = "2026-12-21";
  h.render();
  assert.deepEqual(h.ids(), [23]);
  h.node("#userDateFilter").value = "";
  h.node("#userSellerFilter").value = "";
  h.node("#userOrderSearch").value = "";
  h.node(".order-status-tabs .nav-link.active").value = "all";
  h.render();
  assert.deepEqual(h.ids(), [26, 27, 25, 23, 24]);
  assert.equal(h.node("#customerOrderSort").value, "amount-asc");
});

test("all five status tabs and exact date and ID search keep expected matching cards", () => {
  const h = setup();
  for (const [status, id] of [["pending",25],["packed",27],["shipped",24],["delivered",23],["cancelled",26]]) {
    h.node(".order-status-tabs .nav-link.active").value = status;
    h.render();
    assert.deepEqual(h.ids(), [id]);
  }
  h.node(".order-status-tabs .nav-link.active").value = "all";
  h.node("#userDateFilter").value = "2026-12-25";
  h.render();
  assert.deepEqual(h.ids(), [24]);
  h.node("#userDateFilter").value = "";
  h.node("#userOrderSearch").value = "Order #26";
  h.render();
  assert.deepEqual(h.ids(), [26]);
});

test("notification URL payment/tracking filters remain effective while sorting", () => {
  const h = setup();
  h.run('activeUserUrlFilter = "payment"');
  h.choose("newest");
  assert.deepEqual(h.ids(), [26, 23]);
  h.run('activeUserUrlFilter = "tracking"');
  h.choose("oldest");
  assert.deepEqual(h.ids(), [23, 24]);
});

test("same-day ID and amount ties are deterministic, missing creation dates never use update date", () => {
  const h = setup([
    order(9, "2026-12-22", "pending", "Seller A", "Nine", 50),
    order(11, "", "pending", "Seller A", "Unknown date", 50),
    order(10, "2026-12-22", "pending", "Seller A", "Ten", 50),
  ]);
  h.choose("newest");
  assert.deepEqual(h.ids(), [10, 9, 11]);
  h.choose("oldest");
  assert.deepEqual(h.ids(), [9, 10, 11]);
  h.choose("amount-asc");
  assert.deepEqual(h.ids(), [10, 9, 11]);
  assert.equal(h.run('getCustomerOrderSortDate({created_date: "2026-02-30", updated_at:"2026-12-30"})'), "");
  assert.equal(h.run('getCustomerOrderSortDate({created_at: "Dec 21, 2026"})'), "2026-12-21");
  assert.equal(h.run('getCustomerOrderSortDate({created_date: "2026-12-25", created_at: "Dec 21, 2026"})'), "2026-12-25");
});

test("unparseable cards sort after known amounts, valid IDs use numeric comparison and inputs are not mutated", () => {
  const h = setup();
  h.run(`testCards = [
    {orderId:"unknown", date:"", amount:NaN, position:0},
    {orderId:"9007199254740992", date:"2026-12-21", amount:20, position:1},
    {orderId:"9007199254740993", date:"2026-12-21", amount:20, position:2},
    {orderId:"1", date:"2026-12-21", amount:100, position:3}
  ]`);
  assert.deepEqual(Array.from(h.run('sortCustomerOrderCards(testCards,"amount-asc").map(c=>c.orderId)')), ["9007199254740993","9007199254740992","1","unknown"]);
  assert.deepEqual(Array.from(h.run('sortCustomerOrderCards(testCards,"amount-desc").map(c=>c.orderId)')), ["1","9007199254740993","9007199254740992","unknown"]);
  assert.deepEqual(Array.from(h.run("testCards.map(c=>c.position)")), [0,1,2,3]);
});

test("seller/admin/unknown roles cannot activate or render customer sorting", () => {
  for (const role of ["seller", "admin", "guest"]) {
    const h = setup(fixtures, role);
    assert.equal(h.run("isCustomerOrderSortEnabled()"), false);
    assert.equal(h.run("isUserView()"), false);
    assert.equal(h.node("#customerOrderSortControl").props.hidden, true);
    assert.equal(h.node("#customerOrderSort").props.disabled, true);
    assert.equal(h.node("#userOrderFilters").classes.has("flex-wrap"), false);
    h.choose("amount-desc");
    h.render();
    assert.deepEqual(h.ids(), []);
  }
});

test("seller starts in Customer Orders only, removing both purchase switchers and retaining seller controls", () => {
  assert.doesNotMatch(markup, /My Purchases|seller-order-view-switcher|data-view="purchases"/);
  assert.doesNotMatch(source, /currentSellerOrderView|isSellerPurchasesView|seller-order-view-btn/);
  const h = setup(fixtures, "seller", { userId: 10, username: "Seller A" });
  h.startup();
  assert.equal(h.run("isSellerSalesView() && isAdminView() && !isUserView()"), true);
  assert.equal(h.node("#adminWorkingPanel").props.hidden, false);
  assert.equal(h.node("#userWorkingPanel").props.hidden, true);
  assert.deepEqual(h.managementIds(), [25, 24, 23]);
  assert.equal(h.node("#totalOrdersCount").content, 3);
  assert.match(h.node("#adminOrderCards").cards[0], /btn-update-status/);
  assert.match(h.node("#adminOrderCards").cards[0], /btn-view-order/);
  assert.deepEqual(h.requests.filter(([url]) => url.startsWith("/api/checkout/")), [["/api/checkout/all","GET"]]);
});

test("legacy seller purchase URLs and old status/filter URLs always request sales, not buyer history", () => {
  for (const search of [
    "?view=purchases",
    "?view=PURCHASES&status=pending&filter=payment",
    "?status=delivered",
    "?filter=tracking",
    "?view=purchases&open=details&order_id=25&seller_id=10",
  ]) {
    const h = setup(fixtures, "seller", { userId: 10, username: "Seller A", search });
    h.startup();
    assert.equal(h.node("#adminWorkingPanel").props.hidden, false, search);
    assert.equal(h.node("#userWorkingPanel").props.hidden, true, search);
    assert.equal(h.run("activeUserUrlFilter"), "", search);
    assert.equal(h.node("#customerOrderSort").props.disabled, true, search);
    assert.deepEqual(h.managementIds(), [25, 24, 23], search);
    assert.deepEqual(h.requests.filter(([url]) => url.startsWith("/api/checkout/")), [["/api/checkout/all","GET"]], search);
    assert.equal(h.pendingTimers.length, 0, search);
  }
});

test("legitimate seller sales deep links still open eligible order details using management data", () => {
  const h = setup(fixtures, "seller", { userId: 10, username: "Seller A", search: "?view=sales&open=details&order_id=25&seller_id=10&status=pending" });
  h.startup();
  assert.equal(h.pendingTimers.length, 1);
  h.run("var testDetail = null; populateOrderDetails = (order, items) => { testDetail = [order.checkout_id, items[0].seller_id] }");
  h.pendingTimers[0]();
  assert.deepEqual(Array.from(h.run("testDetail")), [25, 10]);
  assert.equal(h.node("#orderDetailsModal").modal, "show");
  assert.deepEqual(h.requests.filter(([url]) => url.startsWith("/api/checkout/")), [["/api/checkout/all","GET"]]);
});

test("customer still requests buyer history with URL filters and administrator still requests management", () => {
  const buyer = setup(fixtures, "user", {search:"?status=pending"});
  buyer.startup();
  assert.deepEqual(buyer.ids(), [25]);
  assert.equal(buyer.node("#userWorkingPanel").props.hidden, false);
  assert.equal(buyer.node("#customerOrderSort").props.disabled, false);
  assert.deepEqual(buyer.requests.filter(([url]) => url.startsWith("/api/checkout/")), [["/api/checkout/orders","GET"]]);

  const admin = setup(fixtures, "admin", {search:"?view=purchases&filter=tracking"});
  admin.startup();
  assert.equal(admin.node("#adminWorkingPanel").props.hidden, false);
  assert.equal(admin.node("#userWorkingPanel").props.hidden, true);
  assert.equal(admin.node("#customerOrderSort").props.disabled, true);
  assert.deepEqual(admin.managementIds(), [27, 26, 25, 24, 23]);
  assert.deepEqual(admin.requests.filter(([url]) => url.startsWith("/api/checkout/")), [["/api/checkout/all","GET"]]);
});

test("no buyer order-list request for signed-out or unsupported-role sessions", () => {
  for (const [role, options] of [["user",{signedOut:true}], ["seller",{signedOut:true}], ["guest",{}]]) {
    const h = setup(fixtures, role, options);
    h.startup();
    assert.deepEqual(h.requests.filter(([url]) => url.startsWith("/api/checkout/")), []);
  }
});

test("empty customer results remain empty and existing ownership filter still precedes sorting", () => {
  const empty = setup([]);
  empty.choose("oldest");
  assert.match(empty.node("#userOrderListCards").content, /No orders found/);
  assert.deepEqual(empty.ids(), []);
  const other = order(99,"2026-12-31","pending","Seller A","Foreign fixture",1,{user_id:202});
  const h = setup([other,...fixtures]);
  h.choose("amount-asc");
  assert.deepEqual(h.ids(), [26,27,25,23,24]);
});
