// Exercise the real form handlers offline. No browser session or API is used.
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const { test } = require("node:test");
const vm = require("node:vm");

const html = readFileSync(join(__dirname, "../manageAccounts.html"), "utf8");
const script = readFileSync(join(__dirname, "../assets/js/manageAcc.js"), "utf8");
const components = ["first_name", "middle_name", "last_name"];
const edited = { first_name: "Ana María", middle_name: "李", last_name: "O'Neill de la Cruz" };

function page() {
  const requests = [], nodes = new Map(), document = {};
  function $(selector) {
    if (!nodes.has(selector)) {
      nodes.set(selector, {
        0: { reset() {} }, value: "", content: "", properties: {}, handlers: {},
        ajaxStart() {}, ajaxComplete() {}, ready() {},
        on(event, ...args) { this.handlers[event] = args.at(-1); return this; },
        val(value) {
          if (!arguments.length) return this.value;
          this.value = String(value);
          return this;
        },
        text(value) {
          if (!arguments.length) return this.content;
          this.content = value;
          return this;
        },
        prop(key, value) {
          if (arguments.length === 1) return this.properties[key];
          this.properties[key] = value;
          return this;
        },
        data() { return selector.id; },
        attr(key, value) { return this.prop(key, value); },
        addClass() { return this; }, removeClass() { return this; },
        show() { return this; }, hide() { return this; }, html() { return this; },
      });
    }
    return nodes.get(selector);
  }
  $.cookie = key => key === "role" ? "admin" : "synthetic";
  $.ajax = request => { request.beforeSend?.(); requests.push(request); };
  class FormData extends Map {
    constructor() {
      super();
      // Include the edit controls just as native FormData does before omission.
      const form = html.match(/<form[^>]*id="editAccountForm"[\s\S]*?<\/form>/)[0];
      for (const [, id, name] of form.matchAll(/<(?:input|select)[^>]*id="([^"]+)"[^>]*name="([^"]+)"/g)) {
        this.set(name, $("#" + id).val());
      }
    }
  }
  const context = vm.createContext({
    $, document, FormData, window: { APP_CONFIG: { API_BASE_URL: "http://127.0.0.1:8000" } },
    Swal: { fire: () => ({ then() {} }) },
  });
  vm.runInContext(script, context);
  vm.runInContext("setupRegistrationForm(); setupEditButtons(); setupAccountUpdate();", context);
  const event = { preventDefault() {} };
  const open = id => {
    $(document).handlers.click.call({ id }, event);
    const request = requests.shift();
    assert.equal(request.method, "GET");
    assert.ok(request.url.endsWith("/api/getAccount_id/" + id));
    return request;
  };
  function submit(selector) {
    const form = $(selector);
    form.handlers.submit.call(form[0], event);
    return requests.shift();
  }
  return { $, open, create: () => submit("#accountForm"), save: () => submit("#editAccountForm") };
}

test("create and edit have distinct labels and errors, and the listing retains one Fullname column", () => {
  assert.equal(html.match(/<th>Fullname<\/th>/g).length, 1);
  assert.doesNotMatch(html, /name="(?:fullname|editFullname)"/);
  assert.match(html, /id="editLegacyNameChoice" hidden/);
  for (const prefix of ["", "edit_"]) {
    for (const key of components) {
      const id = prefix + key;
      const input = html.match(new RegExp('<input[^>]*id="' + id + '"[^>]*>'))[0];
      assert.ok(input.includes('name="' + key + '"'));
      assert.ok(input.includes(id + "Error"));
      assert.ok(input.includes(prefix ? "editFullnameError" : "fullnameError"));
      assert.ok(html.includes('for="' + id + '"'));
      assert.equal(input.includes("required"), !prefix && key !== "middle_name");
    }
  }
});

test("administrator creation sends structured JSON, role and authentication with optional middle", () => {
  for (const middle of ["", " 李 "]) {
    const ui = page();
    ui.$("#role").val("seller");
    ui.$("#first_name").val(" Ana María ");
    ui.$("#last_name").val(edited.last_name);
    ui.$("#middle_name").val(middle);
    const req = ui.create();
    assert.equal(req.type, "POST");
    assert.ok(req.url.endsWith("/api/admin/create-account"));
    assert.equal(req.contentType, "application/json");
    assert.ok(req.headers.Authorization);
    const data = JSON.parse(req.data);
    assert.equal(data.role, "seller");
    assert.equal(data.first_name, edited.first_name);
    assert.equal(data.middle_name, middle.trim() || null);
    assert.equal(data.last_name, edited.last_name);
    assert.ok(!("fullname" in data));
    req.error({ status: 422, responseJSON: { errors: { middle_name: ["Invalid middle."] } } });
    assert.equal(ui.$("#middle_nameError").text(), "Invalid middle.");
  }
});

test("create blocks blank names and counts Unicode code points and separators", () => {
  const ui = page();
  assert.equal(ui.create(), undefined);
  assert.match(ui.$("#first_nameError").text(), /first name/);
  assert.match(ui.$("#last_nameError").text(), /last name/);
  ui.$("#first_name").val("𐐀".repeat(254));
  ui.$("#last_name").val("X");
  assert.equal(ui.create(), undefined);
  assert.match(ui.$("#fullnameError").text(), /255/);
  ui.$("#first_name").val("𐐀".repeat(253));
  assert.ok(ui.create());
});

test("administrator preserves loaded components on role edits and explicitly clears middle via FormData", () => {
  const ui = page();
  ui.open(11).success({ user_id: 11, ...edited, role: "user" });
  assert.equal(ui.$("#editLegacyNameChoice").prop("hidden"), true);
  for (const key of components) assert.equal(ui.$("#edit_" + key).val(), edited[key]);
  ui.$("#editRole").val("seller");
  const req = ui.save();
  assert.ok(req.url.endsWith("/api/updateAccount/11"));
  assert.equal(req.method, "POST");
  assert.equal(req.data.get("_method"), "PUT");
  assert.equal(req.data.get("editRole"), "seller");
  assert.ok(req.headers.Authorization);
  for (const key of components) assert.ok(!req.data.has(key));
  req.complete();
  ui.$("#edit_middle_name").val(" ");
  const changed = ui.save();
  assert.equal(changed.data.get("middle_name"), "");
  assert.equal(changed.data.get("last_name"), edited.last_name);
  assert.equal(changed.data.get("first_name"), edited.first_name);
  changed.error({ status: 422, responseJSON: { errors: { first_name: ["Invalid first."], fullname: ["Too long."] } } });
  assert.equal(ui.$("#edit_first_nameError").text(), "Invalid first.");
  assert.equal(ui.$("#editFullnameError").text(), "Too long.");
  assert.equal(ui.$("#first_nameError").text(), "");
});

test("legacy edits omit suggestions unless confirmed, then use authoritative components", () => {
  const ui = page();
  ui.open(12).success({ user_id: 12, fullname: "Ana María Cruz" });
  assert.equal(ui.$("#editLegacyNameChoice").prop("hidden"), false);
  const untouched = ui.save();
  for (const key of components) assert.ok(!untouched.data.has(key));
  untouched.complete();
  ui.$("#editConfirmName").prop("checked", true);
  const req = ui.save();
  assert.equal(req.data.get("first_name"), "Ana María");
  assert.equal(req.data.get("last_name"), "Cruz");
  req.success({ status: 200, user: { user_id: 12, ...edited } });
  assert.equal(ui.$("#edit_last_name").val(), edited.last_name);
  assert.equal(ui.$("#editLegacyNameChoice").prop("hidden"), true);
  assert.equal(ui.$("#editConfirmName").prop("checked"), false);
});

test("a late account response cannot overwrite the next edit, including a single-word legacy account", () => {
  const ui = page();
  const stale = ui.open(11);
  const current = ui.open(12);
  assert.equal(ui.save(), undefined);
  current.success({ user_id: 12, fullname: "Mononym" });
  stale.success({ user_id: 11, ...edited });
  assert.equal(ui.$("#edit_first_name").val(), "Mononym");
  const unchanged = ui.save();
  assert.equal(unchanged.data.has("first_name"), false);
  unchanged.complete();
  ui.$("#editConfirmName").prop("checked", true);
  assert.equal(ui.save(), undefined);
  assert.match(ui.$("#edit_last_nameError").text(), /last name/);
  ui.$("#editConfirmName").prop("checked", false);
  ui.$("#edit_last_name").val("Family");
  assert.equal(ui.save().data.get("last_name"), "Family");
});

test("admin modal layout retains form controls, scoped stylesheet and independent password toggles", () => {
  assert.match(html, /href="assets\/css\/manage-accounts-form\.css"/);
  assert.match(html, /src="assets\/js\/password-toggle\.js"/);
  for (const id of ["accountForm", "editAccountForm"]) {
    const form = html.match(new RegExp('<form[^>]*id="' + id + '"[\\s\\S]*?<\\/form>'))[0];
    assert.match(form, /class="modal-body"/);
    assert.match(form, /class="account-form-grid account-name-grid"/);
    assert.match(form, /class="modal-footer"/);
    assert.match(form, /type="button"[\s\S]*?data-dismiss="modal"/);
    assert.match(form, /type="submit"/);
  }
  for (const id of ["password", "password_confirmation"]) {
    assert.match(html, new RegExp('<input[^>]*type="password"[^>]*id="' + id + '"'));
    const toggle = html.match(new RegExp('<button[^>]*data-target="' + id + '"[^>]*>'))[0];
    assert.match(toggle, /type="button"/);
    assert.match(toggle, /aria-pressed="false"/);
  }
});

test("closing the Add Account modal re-masks both revealed passwords", () => {
  const ui = page();
  const handler = ui.$("#accountModal").handlers["hidden.bs.modal"];
  assert.equal(typeof handler, "function");
  let clicks = 0;
  handler.call({
    querySelectorAll(selector) {
      assert.match(selector, /aria-pressed="true"/);
      return [{click() { clicks++; }}, {click() { clicks++; }}];
    },
  });
  assert.equal(clicks, 2);
});
