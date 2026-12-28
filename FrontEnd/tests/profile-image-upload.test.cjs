// Runs the real account.js handlers with DOM/AJAX mocks: no browser, API or database.
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const { test } = require("node:test");
const vm = require("node:vm");

function page() {
  const elements = new Map();
  const requests = [];
  const alerts = [];
  let ready;
  let reloads = 0;
  const input = {
    files: [],
    validityMessage: "",
    reports: 0,
    setCustomValidity(message) { this.validityMessage = message; },
    reportValidity() { this.reports++; },
  };
  function $(selector) {
    // Apply jQuery setters to each matched control, including on a retry.
    if (typeof selector === "string" && (selector.includes(",") || selector === ".error-message")) {
      const ids = selector === ".error-message"
        ? [...elements.keys()].filter(id => /^#.*Error$/.test(id) && id !== "#imageError")
        : selector.split(/,\s*/);
      const group = {};
      for (const method of ["text", "val", "attr", "addClass", "removeClass"]) {
        group[method] = (...args) => {
          for (const id of ids) $(id)[method](...args);
          return group;
        };
      }
      return group;
    }
    if (!elements.has(selector)) {
      const element = {
        0: selector === "#image" ? input : {},
        length: 1,
        handlers: {},
        properties: {},
        classes: new Set(),
        attributes: { src: "saved-profile.png" },
        textValue: "",
        ready(callback) { ready = callback; return this; },
        on(event, ...args) { this.handlers[event] = args.at(-1); return this; },
        off(event) { delete this.handlers[event]; return this; },
        show() { return this; },
        hide() { return this; },
        addClass(name) { this.classes.add(name); return this; },
        removeClass(name) { this.classes.delete(name); return this; },
        click() { return this; },
        submit() { return this; },
        ajaxStart() { return this; },
        ajaxComplete() { return this; },
        prop(key, value) {
          if (arguments.length === 1) return this.properties[key];
          this.properties[key] = value;
          return this;
        },
        text(value) { this.textValue = value; return this; },
        attr(key, value) {
          if (arguments.length === 1) return this.attributes[key];
          this.attributes[key] = value;
          return this;
        },
        val(value) {
          if (arguments.length) { this.value = value; return this; }
          return this.value ?? "101";
        },
      };
      elements.set(selector, element);
    }
    return elements.get(selector);
  }
  $.ajax = (request) => requests.push(request);
  $.cookie = () => {};
  const context = vm.createContext({
    window: { APP_CONFIG: { API_BASE_URL: "http://127.0.0.1:8000" }, location: { reload() { reloads++; } } },
    document: {},
    $,
    console,
    FormData: class { constructor(form) { this.form = form; } },
    Swal: { fire(options) { alerts.push(options); return { then(fn) { fn(); } }; } },
    location: { reload() { reloads++; } },
  });
  vm.runInContext(readFileSync(join(__dirname, "../assets/js/account.js"), "utf8"), context);
  // Skip session and navigation setup. Profile tests trigger the real loader below.
  vm.runInContext("load_user = () => {}; displayAddresses = () => {}; setupSidebarToggle = () => {};", context);
  ready();
  return {
    $, input, requests, alerts,
    get reloads() { return reloads; },
    loadAccount(account) {
      context.loadAccountInfo(account.username, "synthetic-token");
      const request = requests.shift();
      assert.equal(request.method, "GET");
      assert.equal(request.url, "http://127.0.0.1:8000/api/getAccount_username/synthetic-user");
      request.success(account);
      request.complete();
    },
    choose(file) {
      input.files = file ? [file] : [];
      $("#image").handlers.change.call(input);
    },
    submit() { $("#account-form").handlers.submit.call({}, { preventDefault() {} }); },
  };
}

const image = (name, type, size = 100) => ({ name, type, size });

test("unsupported, empty and oversized selections never submit or replace the saved picture", () => {
  for (const file of [
    image("fixture.txt", "text/plain"),
    image("fixture.svg", "image/svg+xml"),
    image("fixture.png", "text/plain"),
    image("fixture.jpg.txt", "image/jpeg"),
    image("constructor", ""),
    image("fixture.png", "image/png", 0),
    image("fixture.webp", "image/webp", 10 * 1024 * 1024 + 1),
  ]) {
    const ui = page();
    ui.choose(file);
    ui.submit();
    assert.ok(ui.input.validityMessage);
    assert.equal(ui.input.reports, 1);
    assert.equal(ui.requests.length, 0);
    assert.equal(ui.reloads, 0);
    assert.equal(ui.$("#editProfilePic").properties.disabled, undefined);
    assert.equal(ui.$("#profileImg").attributes.src, "saved-profile.png");
    assert.equal(ui.$("#navbarProfileImage").attributes.src, "saved-profile.png");
  }
});

test("empty selection is blocked without constructing an upload", () => {
  const ui = page();
  ui.submit();
  assert.match(ui.input.validityMessage, /select a file/i);
  assert.equal(ui.requests.length, 0);
});

test("supported formats, uppercase extension and unavailable browser MIME can submit", () => {
  for (const file of [
    image("fixture.jpg", "image/jpeg"), image("fixture.jpeg", "image/jpeg"),
    image("fixture.png", "image/png"), image("fixture.gif", "image/gif"),
    image("fixture.WEBP", "image/webp", 10 * 1024 * 1024),
    image("fixture.png", ""),
  ]) {
    const ui = page();
    ui.choose(file);
    ui.submit();
    assert.equal(ui.input.validityMessage, "");
    assert.equal(ui.requests.length, 1);
    const request = ui.requests[0];
    assert.equal(request.url, "http://127.0.0.1:8000/api/updateImageAccount/101");
    assert.equal(request.method, "POST");
    assert.equal(request.processData, false);
    assert.equal(request.contentType, false);
    assert.equal(ui.$("#editProfilePic").properties.disabled, true);
    request.complete();
    assert.equal(ui.$("#editProfilePic").properties.disabled, false);
    assert.equal(ui.$("#editProfilePic").textValue, "Upload Profile Picture");
  }
});

test("correcting an invalid choice clears validation and permits submission", () => {
  const ui = page();
  ui.choose(image("fixture.txt", "text/plain"));
  ui.choose(image("fixture.webp", "image/webp"));
  ui.submit();
  assert.equal(ui.input.validityMessage, "");
  assert.equal(ui.$("#imageError").textValue, "");
  assert.equal(ui.requests.length, 1);
});

test("API field errors are shown without a success message or saved-picture reload", () => {
  const ui = page();
  ui.choose(image("fixture.png", "image/png"));
  ui.submit();
  ui.requests[0].error({ status: 422, responseJSON: {
    msg: "Please check the selected profile picture.",
    errors: { image: ["Invalid image content."] },
  } });
  ui.requests[0].complete();
  assert.equal(ui.$("#imageError").textValue, "Invalid image content.");
  assert.equal(ui.alerts[0].icon, "error");
  assert.equal(ui.alerts[0].text, "Invalid image content.");
  assert.equal(ui.reloads, 0);
  assert.equal(ui.$("#profileImg").attributes.src, "saved-profile.png");
  assert.equal(ui.$("#navbarProfileImage").attributes.src, "saved-profile.png");
  assert.equal(ui.$("#editProfilePic").properties.disabled, false);
});

test("network/server errors retain the saved picture and restore the button", () => {
  const ui = page();
  ui.choose(image("fixture.jpg", "image/jpeg"));
  ui.submit();
  ui.requests[0].error({ status: 500 });
  ui.requests[0].complete();
  assert.equal(ui.alerts[0].text, "Unable to upload your profile picture.");
  assert.equal(ui.reloads, 0);
  assert.equal(ui.$("#profileImg").attributes.src, "saved-profile.png");
  assert.equal(ui.$("#editProfilePic").properties.disabled, false);
});

test("successful upload preserves Profile Saved and reload behavior", () => {
  const ui = page();
  ui.choose(image("fixture.webp", "image/webp"));
  ui.submit();
  ui.requests[0].success({ status: 200 });
  ui.requests[0].complete();
  assert.equal(ui.alerts[0].title, "Profile Saved");
  assert.equal(ui.reloads, 1);
});

// These exercise real account handlers with UI/network doubles, without HTTP.
function accountPage({
  fullname = "Synthetic Account", password = "", confirmation = password, current = "", ...components
} = {}) {
  const ui = page();
  ui.loadAccount({
    user_id: 101, username: "synthetic-user", phone_number: "00000000000",
    fullname, ...components, email: "synthetic@example.invalid", role: "user", image: "saved-profile.png",
  });
  ui.$("#password").val(password);
  ui.$("#password_confirmation").val(confirmation);
  ui.$("#current_password").val(current);
  ui.saveAccount = () => ui.$("#signupForm").handlers.submit({ preventDefault() {} });
  return ui;
}

test("profile markup places name fields between username and phone and links their errors", () => {
  const html = readFileSync(join(__dirname, "../account.html"), "utf8");
  const form = html.match(/<form\b[^>]*id="signupForm"[^>]*>[\s\S]*?<\/form>/)[0];
  const fields = form.matchAll(/<(?:input|select|textarea)\b(?![^>]*type="checkbox")[^>]*\bid="([^"]+)"/g);
  assert.deepEqual(Array.from(fields, match => match[1]), [
    "username", "first_name", "middle_name", "last_name", "phone_number",
    "email", "current_password", "password", "password_confirmation", "role",
  ]);
  assert.match(form, /id="legacyNameChoice" hidden/);
  assert.match(form, /for="confirmName">Confirm Name/);

  const input = id => html.match(new RegExp(`<input\\b[^>]*id="${id}"[^>]*>`))[0];
  assert.doesNotMatch(html, /id="fullname"/);
  assert.doesNotMatch(html, /profileNameHelp/);
  assert.doesNotMatch(form.replace(/\s+/g, " "),
    /The split below is a suggestion|First and last names are required only if/);
  assert.match(html, /Middle Name \(optional\)/);
  for (const [id, autocomplete] of [
    ["first_name", "given-name"], ["middle_name", "additional-name"], ["last_name", "family-name"],
  ]) {
    const field = input(id);
    assert.ok(html.includes(`for="${id}"`));
    assert.ok(field.includes(`autocomplete="${autocomplete}"`));
    assert.doesNotMatch(field, /\brequired\b/); // A legacy name must not block native submit.
    const errors = field.match(/aria-describedby="([^"]+)"/)[1].split(/\s+/);
    assert.ok(errors.includes("fullnameError"));
    assert.ok(errors.includes(`${id}Error`));
  }
  for (const id of ["first_nameError", "middle_nameError", "last_nameError", "fullnameError"]) {
    assert.match(html, new RegExp(`id="${id}"\\s+role="alert"`));
  }
  assert.match(input("email"), /\breadonly\b/);
  assert.match(html, /<select[^>]*id="role"[^>]*\bdisabled\b/);
  for (const id of ["current_password", "password", "password_confirmation"]) {
    assert.match(input(id), /type="password"/);
    assert.ok(html.includes(`data-target="#${id}"`));
  }
});

test("profile suggests the final word of a legacy name but sends no name keys on unrelated edits", () => {
  for (const [fullname, first, last] of [
    ["Synthetic Account", "Synthetic", "Account"],
    ["  Ana  María\tde la\u2003Cruz  ", "Ana María de la", "Cruz"],
    ["  李  ", "李", ""],
    ["   ", "", ""],
  ]) {
    const ui = accountPage({ fullname });
    assert.equal(ui.$("#first_name").val(), first);
    assert.equal(ui.$("#middle_name").val(), "");
    assert.equal(ui.$("#last_name").val(), last);
    ui.$("#phone_number").val(" 00000000001 ");
    ui.saveAccount();
    assert.equal(ui.requests.length, 1);
    assert.deepEqual(JSON.parse(ui.requests[0].data), {
      username: "synthetic-user", phone_number: "00000000001",
    });
  }
});

test("confirmed components round-trip without guessing, including a compound surname and removal of middle", () => {
  const ui = accountPage({
    first_name: "Ana María", middle_name: "李", last_name: "de la Cruz", fullname: "Ana María 李 de la Cruz",
  });
  assert.equal(ui.$("#first_name").val(), "Ana María");
  assert.equal(ui.$("#middle_name").val(), "李");
  assert.equal(ui.$("#last_name").val(), "de la Cruz");
  assert.equal(ui.$("#legacyNameChoice").prop("hidden"), true);
  ui.saveAccount();
  assert.deepEqual(Object.keys(JSON.parse(ui.requests[0].data)).sort(), ["phone_number", "username"]);
  ui.$("#middle_name").val("");
  ui.saveAccount();
  const data = JSON.parse(ui.requests[1].data);
  assert.equal(data.first_name, "Ana María");
  assert.equal(data.middle_name, null);
  assert.equal(data.last_name, "de la Cruz");
});

test("legacy confirmation sends unchanged suggestions once and loads the authoritative response", () => {
  const ui = accountPage({ fullname: "Ana María Cruz", first_name: null, middle_name: null, last_name: null });
  assert.equal(ui.$("#legacyNameChoice").prop("hidden"), false);
  assert.equal(ui.$("#confirmName").prop("checked"), false);
  ui.$("#confirmName").prop("checked", true);
  ui.saveAccount();
  const data = JSON.parse(ui.requests[0].data);
  assert.equal(data.first_name, "Ana María");
  assert.equal(data.middle_name, null);
  assert.equal(data.last_name, "Cruz");
  ui.requests[0].success({ user: {
    first_name: "Ana", middle_name: "María", last_name: "Cruz", fullname: "Ana María Cruz",
  } });
  assert.equal(ui.$("#first_name").val(), "Ana");
  assert.equal(ui.$("#middle_name").val(), "María");
  assert.equal(ui.$("#legacyNameChoice").prop("hidden"), true);
  assert.equal(ui.$("#confirmName").prop("checked"), false);
  ui.saveAccount();
  assert.deepEqual(Object.keys(JSON.parse(ui.requests[1].data)).sort(), ["phone_number", "username"]);
});

test("explicit confirmation needs a last name and component feedback clears on retry", () => {
  const ui = accountPage({ fullname: "Mononym" });
  ui.$("#confirmName").prop("checked", true);
  ui.saveAccount();
  assert.equal(ui.requests.length, 0);
  assert.match(ui.$("#last_nameError").textValue, /last name/);
  ui.$("#last_name").val("Family");
  ui.saveAccount();
  ui.requests[0].error({ status: 422, responseJSON: { errors: { middle_name: ["Invalid middle."] } } });
  assert.equal(ui.$("#middle_nameError").textValue, "Invalid middle.");
  assert.equal(ui.$("#middle_name").attr("aria-invalid"), "true");
  ui.saveAccount();
  assert.equal(ui.$("#middle_nameError").textValue, "");
  assert.equal(ui.$("#middle_name").attr("aria-invalid"), "false");
});

test("editing a single-word name requires a last name, undoing the edit allows a password update", () => {
  const fullname = "  Mononym  ";
  const ui = accountPage({ fullname, password: "synthetic-new-password", current: "synthetic-old" });
  ui.$("#middle_name").val("M");
  ui.saveAccount();
  assert.equal(ui.requests.length, 0);
  assert.match(ui.$("#last_nameError").textValue, /last name/);
  ui.$("#middle_name").val("");
  ui.saveAccount();
  assert.equal(ui.requests.length, 1);
  assert.equal(ui.$("#last_nameError").textValue, "");
  assert.equal(ui.$("#last_name").attr("aria-invalid"), "false");
  const data = JSON.parse(ui.requests[0].data);
  assert.ok(!Object.keys(data).some(key => /name$/.test(key) && key !== "username"));
  assert.equal(data.password, "synthetic-new-password");
  ui.requests[0].error({ status: 422, responseJSON: { errors: {
    password: ["You cannot reuse your current or any of your previous five passwords."],
  } } });
  assert.match(ui.$("#passwordError").textValue, /cannot reuse/);
});

test("edited names require nonblank first and last names with individual feedback", () => {
  for (const id of ["first_name", "last_name"]) {
    for (const value of ["", " \t\u2003 "]) {
      const ui = accountPage();
      ui.$(`#${id}`).val(value);
      ui.saveAccount();
      assert.equal(ui.requests.length, 0);
      assert.match(ui.$(`#${id}Error`).textValue, /Please enter/);
      assert.ok(ui.$(`#${id}`).classes.has("is-invalid"));
      assert.equal(ui.$(`#${id}`).attr("aria-invalid"), "true");
    }
  }
  const ui = accountPage();
  ui.$("#first_name").val("");
  ui.$("#last_name").val("");
  ui.saveAccount();
  assert.equal(ui.requests.length, 0);
  assert.ok(ui.$("#first_nameError").textValue && ui.$("#last_nameError").textValue);
});

test("PUT sends trimmed, compound Unicode components with optional middle", () => {
  for (const middle of ["", " \t ", "  María José  "]) {
    const ui = accountPage({ fullname: "Mononym" });
    ui.$("#first_name").val("  李 Anne-Marie  ");
    ui.$("#middle_name").val(middle);
    ui.$("#last_name").val("  O'Neill de la Cruz  ");
    ui.saveAccount();
    assert.equal(ui.requests.length, 1);
    const request = ui.requests[0];
    assert.equal(request.type, "PUT");
    assert.equal(request.url, "http://127.0.0.1:8000/api/account/profile");
    assert.equal(request.contentType, "application/json");
    assert.deepEqual(JSON.parse(request.data), {
      username: "synthetic-user", phone_number: "00000000000",
      first_name: "李 Anne-Marie", middle_name: middle.trim() || null, last_name: "O'Neill de la Cruz",
    });
  }
});

test("the combined 255-code-point limit includes both separators and an optional middle", () => {
  for (const middle of ["", "M"]) {
    const ui = accountPage();
    const first = "𐐀".repeat(middle ? 251 : 253);
    ui.$("#first_name").val(first + "李");
    ui.$("#middle_name").val(middle);
    ui.$("#last_name").val("X");
    ui.saveAccount();
    assert.equal(ui.requests.length, 0);
    assert.match(ui.$("#fullnameError").textValue, /255/);
    ui.$("#first_name").val(first);
    ui.saveAccount();
    assert.equal(ui.requests.length, 1);
    const data = JSON.parse(ui.requests[0].data);
    assert.equal([...[data.first_name, data.middle_name, data.last_name].filter(Boolean).join(" ")].length, 255);
    assert.equal(ui.$("#fullnameError").textValue, "");
  }
});

test("an unchanged single-word name still requires a username and phone number", () => {
  for (const field of ["#username", "#phone_number"]) {
    const ui = accountPage({ fullname: "Mononym" });
    ui.$(field).val("   ");
    ui.saveAccount();
    assert.equal(ui.requests.length, 0);
    assert.equal(ui.alerts[0].title, "Missing Information");
  }
});

test("profile 422 feedback marks all name fields, preserves other errors and clears on retry", () => {
  const ui = accountPage();
  ui.saveAccount();
  ui.requests[0].error({ status: 422, responseJSON: { errors: {
    fullname: ["Full name rejected."], username: ["Username taken."], phone_number: ["Phone taken."],
  } } });
  ui.requests[0].complete();
  assert.equal(ui.$("#fullnameError").textValue, "Full name rejected.");
  assert.equal(ui.$("#usernameError").textValue, "Username taken.");
  assert.equal(ui.$("#phone_numberError").textValue, "Phone taken.");
  const fields = ["#first_name", "#middle_name", "#last_name"];
  for (const field of fields) {
    assert.ok(ui.$(field).classes.has("is-invalid"));
    assert.equal(ui.$(field).attr("aria-invalid"), "true");
  }
  ui.$("#middle_name").val("New");
  ui.saveAccount();
  assert.equal(JSON.parse(ui.requests[1].data).middle_name, "New");
  assert.equal(ui.$("#fullnameError").textValue, "");
  for (const field of fields) {
    assert.ok(!ui.$(field).classes.has("is-invalid"));
    assert.equal(ui.$(field).attr("aria-invalid"), "false");
  }
});

test("invalid profile name edits do not block the separate picture upload", () => {
  const ui = accountPage();
  ui.$("#first_name").val("");
  ui.saveAccount();
  assert.equal(ui.requests.length, 0);
  ui.choose(image("fixture.png", "image/png"));
  ui.submit();
  assert.equal(ui.requests.length, 1);
  assert.equal(ui.requests[0].url, "http://127.0.0.1:8000/api/updateImageAccount/101");
});

test("ordinary profile edits omit password and current-password values", () => {
  const ui = accountPage({ current: "unused-synthetic-value" });
  ui.saveAccount();
  assert.equal(ui.requests.length, 1);
  const data = JSON.parse(ui.requests[0].data);
  assert.deepEqual(Object.keys(data).sort(), ["phone_number", "username"]);
  assert.equal(Object.hasOwn(data, "password"), false);
  assert.equal(Object.hasOwn(data, "current_password"), false);
});

test("password edits require current password and retain length/confirmation checks", () => {
  for (const [password, confirmation, current, error] of [
    ["synthetic-new-password", "synthetic-new-password", "", "#current_passwordError"],
    ["short", "short", "synthetic-old", "#passwordError"],
    ["synthetic-new-password", "different-password", "synthetic-old", "#password_confirmationError"],
  ]) {
    const ui = accountPage({ password, confirmation, current });
    ui.saveAccount();
    assert.equal(ui.requests.length, 0);
    assert.ok(ui.$(error).textValue);
  }
});

test("password submission includes current password and displays API field rejection", () => {
  const ui = accountPage({ password: "synthetic-new-password", current: "synthetic-old" });
  ui.saveAccount();
  const request = ui.requests[0], data = JSON.parse(request.data);
  assert.equal(data.current_password, "synthetic-old");
  assert.equal(data.password_confirmation, data.password);
  request.error({ status: 422, responseJSON: { errors: {
    current_password: ["The current password is incorrect."],
  } } });
  assert.equal(ui.$("#current_passwordError").textValue, "The current password is incorrect.");
});

test("successful password edits clear all three password controls", () => {
  const ui = accountPage({ password: "synthetic-new-password", current: "synthetic-old" });
  ui.saveAccount();
  ui.requests[0].success({ msg: "Profile updated successfully." });
  for (const selector of ["#current_password", "#password", "#password_confirmation"])
    assert.equal(ui.$(selector).val(), "");
});
