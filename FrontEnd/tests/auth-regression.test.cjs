// Offline tests of the actual handlers with synthetic DOM and AJAX mocks.
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const { test } = require("node:test");
const vm = require("node:vm");

function page(script) {
  const nodes = new Map(), requests = [], alerts = [], logs = [];
  let ready;
  function $(selector) {
    if (!nodes.has(selector)) nodes.set(selector, {
      0: { reset() {} }, handlers: {}, value: "synthetic-value", textValue: "",
      ready(fn) { ready = fn; return this; },
      ajaxStart() { return this; }, ajaxComplete() { return this; },
      on(event, fn) { this.handlers[event] = fn; return this; },
      classes: new Set(),
      css() { return this; },
      removeClass(value) { this.classes.delete(value); return this; },
      addClass(value) { this.classes.add(value); return this; },
      val() { return this.value; }, text(value) { this.textValue = value; return this; },
    });
    return nodes.get(selector);
  }
  $.ajax = request => requests.push(request);
  const context = vm.createContext({
    $, document: {}, URLSearchParams,
    window: { APP_CONFIG: { API_BASE_URL: "http://127.0.0.1:8000" },
      location: { search: "?token=synthetic", pathname: "/resetPassword.html", replace() {} } },
    Swal: { fire(options) { alerts.push(options); return { then() {} }; } },
    console: { log(...args) { logs.push(args); }, error() {} },
  });
  vm.runInContext(readFileSync(join(__dirname, "../assets/js", script), "utf8"), context);
  ready();
  return { $, requests, alerts, logs };
}

test("registration distinguishes delivery failure from success", () => {
  const ui = page("registration.js");
  ui.$("#signupForm").handlers.submit({ preventDefault() {} });
  ui.requests[0].success({ verification_email_sent: false, msg: "Account created; use resend." });
  assert.equal(ui.alerts[0].icon, "warning");
  assert.equal(ui.alerts[0].text, "Account created; use resend.");
  ui.requests[0].success({ verification_email_sent: true });
  assert.equal(ui.alerts[1].icon, "success");
});

function submitRegistration(values = {}) {
  const ui = page("registration.js");
  for (const [id, value] of Object.entries(values)) ui.$(`#${id}`).value = value;
  ui.$("#signupForm").handlers.submit({ preventDefault() {} });
  return ui;
}

test("registration requires nonblank first and last names", () => {
  for (const id of ["first_name", "last_name"]) {
    for (const value of ["", " \t\n\u2003 "]) {
      const ui = submitRegistration({ [id]: value });
      assert.equal(ui.requests.length, 0);
      assert.match(ui.$(`#${id}Error`).textValue, /Please enter/);
      assert.ok(ui.$(`#${id}`).classes.has("is-invalid"));
    }
  }
  const ui = submitRegistration({ first_name: " ", last_name: " " });
  assert.equal(ui.requests.length, 0);
  assert.ok(ui.$("#first_nameError").textValue);
  assert.ok(ui.$("#last_nameError").textValue);
});

test("registration sends separate trimmed components, with a nullable middle name", () => {
  for (const middle of ["", " \t ", "  María José  "]) {
    const ui = submitRegistration({ first_name: "  李 Anne-Marie  ", middle_name: middle,
      last_name: "  O'Neill de la Cruz  ", role: "seller" });
    assert.equal(ui.requests.length, 1);
    const data = JSON.parse(ui.requests[0].data);
    assert.equal(data.first_name, "李 Anne-Marie");
    assert.equal(data.middle_name, middle.trim() || null);
    assert.equal(data.last_name, "O'Neill de la Cruz");
    assert.equal(ui.requests[0].url, "http://127.0.0.1:8000/api/register");
    assert.equal(data.role, "seller");
    assert.equal(data.password_confirmation, "synthetic-value");
    assert.equal(data.password, "synthetic-value");
    assert.deepEqual(Object.keys(data).sort(), ["username", "email", "phone_number", "password",
      "password_confirmation", "first_name", "middle_name", "last_name", "role"].sort());
  }
});

test("registration enforces the combined 255 Unicode-character limit including separators", () => {
  for (const char of ["a", "李", "𐐀"]) {
    const accepted = submitRegistration({ first_name: char.repeat(253), middle_name: "", last_name: "X" });
    assert.equal(accepted.requests.length, 1);
    const rejected = submitRegistration({ first_name: char.repeat(253), middle_name: "M", last_name: "X" });
    assert.equal(rejected.requests.length, 0);
    assert.match(rejected.$("#fullnameError").textValue, /255/);
    const over = submitRegistration({ first_name: char.repeat(254), middle_name: "", last_name: "X" });
    assert.equal(over.requests.length, 0);
  }
});

test("registration associates each component error with its input", () => {
  for (const field of ["first_name", "middle_name", "last_name"]) {
    const ui = submitRegistration();
    ui.requests[0].error({ status: 422, responseJSON: { errors: { [field]: ["Invalid component."] } } });
    assert.equal(ui.$(`#${field}Error`).textValue, "Invalid component.");
    assert.ok(ui.$(`#${field}`).classes.has("is-invalid"));
  }
});

test("registration keeps backend fullname, password confirmation and other field feedback visible", () => {
  const ui = submitRegistration();
  ui.requests[0].error({ status: 422, responseJSON: { errors: {
    fullname: ["Full name rejected."], password: ["Password confirmation does not match."],
    email: ["Email already registered."], role: ["Invalid role."],
  } } });
  assert.equal(ui.$("#fullnameError").textValue, "Full name rejected.");
  assert.ok(ui.$("#first_name, #middle_name, #last_name").classes.has("is-invalid"));
  assert.equal(ui.$("#password_confirmationError").textValue, "Password confirmation does not match.");
  assert.equal(ui.$("#emailError").textValue, "Email already registered.");
  assert.equal(ui.$("#roleError").textValue, "Invalid role.");
});

test("registration markup preserves native validation, autocomplete and password controls", () => {
  const html = readFileSync(join(__dirname, "../register.html"), "utf8");
  for (const [id, autocomplete, required] of [["first_name", "given-name", true],
    ["middle_name", "additional-name", false], ["last_name", "family-name", true]]) {
    const input = html.match(new RegExp(`<input\\b[^>]*id="${id}"[^>]*>`))[0];
    assert.ok(input.includes(`autocomplete="${autocomplete}"`));
    assert.equal(/\brequired\b/.test(input), required);
    assert.ok(input.includes("fullnameError"));
    assert.ok(input.includes(`${id}Error`));
    assert.ok(html.includes(`id="${id}Error"`));
    assert.ok(html.includes(`for="${id}"`));
  }
  assert.doesNotMatch(html, /id="fullname"/);
  assert.match(html, /id="fullnameError" role="alert"/);
  for (const id of ["password", "password_confirmation"]) {
    const input = html.match(new RegExp(`<input\\b[^>]*id="${id}"[^>]*>`))[0];
    assert.match(input, /minlength="8"/);
    assert.match(input, /required/);
    assert.ok(html.includes(`data-target="${id}"`));
  }
});

test("reset displays server validation and does not log the token", () => {
  const ui = page("resetPasswrd.js");
  ui.$("#resetPasswordForm").handlers.submit({ preventDefault() {} });
  ui.requests[0].error({ responseJSON: { errors: { password: ["Password is too short."] } } });
  assert.equal(ui.$("#passwordError").textValue, "Password is too short.");
  assert.equal(ui.alerts[0].text, "Password is too short.");
  assert.equal(ui.logs.length, 0);
});
