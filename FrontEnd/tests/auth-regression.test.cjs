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
      css() { return this; }, removeClass() { return this; }, addClass() { return this; },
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

test("reset displays server validation and does not log the token", () => {
  const ui = page("resetPasswrd.js");
  ui.$("#resetPasswordForm").handlers.submit({ preventDefault() {} });
  ui.requests[0].error({ responseJSON: { errors: { password: ["Password is too short."] } } });
  assert.equal(ui.$("#passwordError").textValue, "Password is too short.");
  assert.equal(ui.alerts[0].text, "Password is too short.");
  assert.equal(ui.logs.length, 0);
});
