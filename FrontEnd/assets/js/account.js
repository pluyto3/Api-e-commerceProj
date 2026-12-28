// ==========================
// Global Configuration
// ==========================
const ip = window.APP_CONFIG?.API_BASE_URL?.replace(/\/$/, "") || null;

let token = null;
let usr = null;
let role = null;
let profileImage = null;
let accountInfoRequest = null;
let accountInfoLoaded = false;
let loadedProfileName = null;

// Browser checks improve feedback; the API still validates file content.
function getProfileImageError(file) {
  if (!file) return "Please select a file.";

  const mimeTypes = {
    jpg: "image/jpeg",
    jpeg: "image/jpeg",
    png: "image/png",
    gif: "image/gif",
    webp: "image/webp",
  };
  const extension = file.name.match(/\.(jpe?g|png|gif|webp)$/i)?.[1].toLowerCase();
  const expectedType = mimeTypes[extension];

  if (!expectedType || (file.type && file.type.toLowerCase() !== expectedType)) {
    return "Please select a JPG, JPEG, PNG, GIF, or WEBP image.";
  }
  if (file.size === 0) return "The selected file is empty. Please select an image.";
  if (file.size > 10 * 1024 * 1024) {
    return "The profile picture must not exceed 10 MB.";
  }
  return "";
}

// ==========================
// Load User Session and Update UI
// ==========================
function load_user() {
  usr = $.cookie("username");
  token = $.cookie("token");
  role = $.cookie("role");
  profileImage = $.cookie("profileImage");

  const $displayUsername = $("#displayUsername");
  const $login = $("#login");
  const $register = $("#register");
  const $logout = $("#logout");
  const $cartCount = $("#cart-count");
  const $cartNav = $("#cartNav");
  const $cartNavMobile = $("#cartNavMobile");
  const $adminDashboard = $("#adminDashboard");
  const $navbarProfileImage = $("#navbarProfileImage");
  const $defaultProfileIcon = $("#defaultProfileIcon");
  const $sidebarAccounts = $("#sidebarAccounts");
  const $sidebarSupportInbox = $("#sidebarSupportInbox");
  const $sidebarDashboard = $("#dashboard");
  const $sidebarBrand = $("#brand");
  const $sidebarCategory = $("#category");
  const $sidebarProduct = $("#product");

  if (!usr || !token) {
    // No session → show login/register, hide logout & cart
    $displayUsername.html("My Account");
    $login.show();
    $register.show();
    $logout.hide();
    $cartCount.hide();
    $cartNav.hide();
    $cartNavMobile.hide();
    $adminDashboard.hide();
    $navbarProfileImage.hide();
    $defaultProfileIcon.show();

    $sidebarAccounts.hide();
    $sidebarSupportInbox.hide();
    $sidebarDashboard.hide();
    $sidebarBrand.hide();
    $sidebarCategory.hide();
    $sidebarProduct.hide();
    return;
  }

  // Session exists → show username & logout
  $displayUsername.html(`<b>${usr}</b>`);
  $login.hide();
  $register.hide();
  $logout.show();

  // Match dashboard behavior: show cart for user/seller, hide for admin
  if (role === "user" || role === "seller") {
    $cartCount.show();
    $cartNav.show();
    $cartNavMobile.show();
  } else {
    $cartCount.hide();
    $cartNav.hide();
    $cartNavMobile.hide();
  }

  // Hide account manage if seller or user
  if (role === "seller" || role === "user") {
    $sidebarAccounts.hide();
  } else {
    $sidebarAccounts.show();
  }

  // Show/hide support inbox based on role
  if (role === "admin") {
    $sidebarSupportInbox.show();
  } else {
    $sidebarSupportInbox.hide();
  }

  // Email and role are displayed only for reference on the Profile page.
  // Role/email changes should be done from Manage Accounts.
  $(".role-choice #role").prop("disabled", true);
  $(".email-field input").prop("readonly", true);

  // Hide specific sidebar menus for regular user
  if (role === "user") {
    $sidebarDashboard.hide();
    $sidebarBrand.hide();
    $sidebarCategory.hide();
    $sidebarProduct.hide();
  } else {
    $sidebarDashboard.show();
    $sidebarBrand.show();
    $sidebarCategory.show();
    $sidebarProduct.show();
  }

  // Show admin dashboard for admin/seller only
  role === "admin" || role === "seller"
    ? $adminDashboard.show()
    : $adminDashboard.hide();

  // Load user account info
  if (token && usr) loadAccountInfo(usr, token);
}

// ==========================
// Display Profile Image
// ==========================
function displayProfileImage(imageFilename) {
  const baseUrl = `${ip}/FrontEnd/assets/img/user/`;
  const $img = $("#profileImg");
  const $defaultIcon = $("#defaultIcon");

  $img.off("error"); // Remove previous error handlers

  if (imageFilename && imageFilename.trim() !== "") {
    $img.attr("src", baseUrl + imageFilename).on("error", function () {
      $img.hide();
      $defaultIcon.show();
    });

    $img.show();
    $defaultIcon.hide();
  } else {
    $img.hide();
    $defaultIcon.show();
  }
}

function displayNavbarProfileImage(imageFilename) {
  const baseUrl = `${ip}/FrontEnd/assets/img/user/`;
  const $navbarProfileImage = $("#navbarProfileImage");
  const $defaultProfileIcon = $("#defaultProfileIcon");

  if (imageFilename && String(imageFilename).trim() !== "") {
    $navbarProfileImage.attr("src", baseUrl + imageFilename).show();
    $defaultProfileIcon.hide();
  } else {
    $navbarProfileImage.hide();
    $defaultProfileIcon.show();
  }
}

function populateProfileName(account) {
  const legacy = account.first_name == null && account.last_name == null;
  let first = account.first_name ?? "";
  const middle = account.middle_name ?? "";
  let last = account.last_name ?? "";
  if (legacy) {
    // Suggestions remain local until edited or explicitly confirmed.
    const words = (account.fullname ?? "").trim().split(/\s+/);
    last = words.length > 1 ? words.pop() : "";
    first = words.join(" ");
  }
  // Compare with the values the browser actually displays in single-line inputs.
  loadedProfileName = {
    first: $("#first_name").val(first).val(),
    middle: $("#middle_name").val(middle).val(),
    last: $("#last_name").val(last).val(),
    legacy,
  };
  $("#confirmName").prop("checked", false);
  $("#legacyNameChoice").prop("hidden", !legacy);
}

// ==========================
// Fetch User Account Info
// ==========================
function loadAccountInfo(usr, token) {
  if (accountInfoLoaded || accountInfoRequest) {
    return accountInfoRequest;
  }

  accountInfoRequest = $.ajax({
    url: `${ip}/api/getAccount_username/${usr}`,
    method: "GET",
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
    },
    success: function (res) {
      // Populate user form
      $("#user_id").val(res.user_id);
      $("#username").val(res.username);
      $("#phone_number").val(res.phone_number);
      $("#email").val(res.email);
      if ($("#signupForm").length) populateProfileName(res);
      $("#role").val(res.role);

      displayProfileImage(res.image);
      displayNavbarProfileImage(res.image);

      // Clear password fields
      $("#password, #password_confirmation").val("");
      accountInfoLoaded = true;
    },
    error: function (xhr) {
      console.error("Error fetching account info:", xhr);
      if (xhr.status !== 429) {
        alert("Failed to load account details. Please try again later.");
      }
    },
    complete: function () {
      accountInfoRequest = null;
    },
  });

  return accountInfoRequest;
}

// ==========================
// Toast Notification
// ==========================
function showToast(message, type = "success") {
  const $toast = $("#toastMessage");

  // Change header color dynamically
  const $header = $toast.find(".toast-header");
  if (type === "success") {
    $header.removeClass("bg-danger").addClass("bg-success");
    $header.find("strong").text("Success");
  } else {
    $header.removeClass("bg-success").addClass("bg-danger");
    $header.find("strong").text("Error");
  }

  // Update message
  $toast.find(".toast-body").text(message);

  // Show toast (Bootstrap 4 method)
  $toast.toast("show");
}

// ==========================
// Display User Addresses
// ==========================
function displayAddresses() {
  const $addressList = $("#addressList");

  // Only run on address.html
  if (!$addressList.length) {
    return;
  }

  // Add loading indicator
  $("#addressList").html("<p>Loading addresses...</p>");

  $.ajax({
    url: `${ip}/api/location`,
    method: "GET",
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
    },
    success: function (res) {
      // Extract the array from the response object (adjust if your API uses a different key)
      if (res && res.data && Array.isArray(res.data)) {
        res = res.data; // Now res is the array
      } else {
        console.error(
          "Unexpected response format. Expected { data: [...] }, got:",
          res,
        );
        $("#addressList").html(
          '<p class="text-danger">Invalid response from server.</p>',
        );
        return;
      }

      if (!res || res.length === 0) {
        console.log("No addresses to display");
        $("#addressList").html("<p>No addresses found.</p>");
        return;
      }

      const $addressList = $("#addressList");
      $addressList.empty();

      res.forEach((address) => {
        // Conditionally show 'Default' badge only if is_default is true
        const defaultBadge = address.is_default
          ? '<span class="default-badge">Default</span>'
          : "";

        const deleteButton = address.is_default
          ? "" // Hide delete button for default address
          : `<button class="btn btn-sm btn-outline-danger deleteAddress" data-id="${address.location_id}">Delete</button>`;

        const addressCard = `
          <div class="addressCard">
            <div class="addressInfo d-flex flex-column align-items-start" id="addressInfo">
                <div class="accountDetails d-flex flex-wrap align-items-center">
                  <span class="address-name">${$("<span>").text(address.fullname ?? "").html()}</span>
                  <span class="separator">|</span>
                  <span class="address-phone ml-2">${
                    address.phone_number
                  }</span>
                </div>
                <div class="address-details d-flex flex-column align-items-start">
                  <p class="mb-1 small">${address.purok}, ${
                    address.barangay
                  },</p>
                  <p class="mb-1 small">${address.city}, ${address.province}, ${
                    address.zipcode
                  }</p>
                </div>
            </div>
            <div class="mt-2 d-flex flex-wrap align-items-center">
                ${defaultBadge} 
            </div>
            <div class="text-right mt-2">
                <div class="address-actions">
                    <a href="#" class="text-primary editAddress" data-id="${
                      address.location_id
                    }" data-target="#locationEditModal" data-toggle="modal">Edit</a>
                    <button class="btn btn-sm btn-outline-secondary setDefault" data-id="${
                      address.location_id
                    }"  ${address.is_default ? "disabled" : ""}>${
                      address.is_default ? "Set as Default" : "Set as default"
                    }</button>
                    ${deleteButton}
                </div>
            </div>
            <hr class="admin-hr"/>
          </div>
        `;
        $addressList.append(addressCard);
      });
    },
  });
}

// ==========================
// Sidebar Toggle
// ==========================
function setupSidebarToggle() {
  function isMobileScreen() {
    return window.matchMedia("(max-width: 991.98px)").matches;
  }

  function resetSidebarForMobile() {
    if (isMobileScreen()) {
      $(".sidebar").removeClass("collapsed");
      $(".wrapper").removeClass("sidebar-collapsed");

      // Remove old inline display:none caused by previous jQuery .hide()
      $(".text-link").removeAttr("style");

      $(".menu-btn").show();
      $(".close-btn").hide();
    }
  }

  $(".menu-btn")
    .off("click.sidebarToggle")
    .on("click.sidebarToggle", function () {
      if (isMobileScreen()) return;

      $(".sidebar").addClass("collapsed");
      $(".wrapper").addClass("sidebar-collapsed");

      // Do not use $(".text-link").hide() here
      $(".close-btn").show();
      $(".menu-btn").hide();
    });

  $(".close-btn")
    .off("click.sidebarToggle")
    .on("click.sidebarToggle", function () {
      if (isMobileScreen()) return;

      $(".sidebar").removeClass("collapsed");
      $(".wrapper").removeClass("sidebar-collapsed");

      // Do not use $(".text-link").show() here
      $(".close-btn").hide();
      $(".menu-btn").show();
    });

  resetSidebarForMobile();
  $(window)
    .off("resize.sidebarToggle")
    .on("resize.sidebarToggle", resetSidebarForMobile);
}

// ==========================
// Document Ready
// ==========================
$(document).ready(function () {
  // Check if ip is defined
  if (!ip) {
    console.error("APP_CONFIG is missing.");

    Swal.fire({
      title: "Configuration Error",
      text: "Unable to connect to the server. Please try again later.",
      icon: "error",
    });

    return;
  }
  /* ------------------------------
     Load User Session
  ------------------------------ */
  load_user();
  displayAddresses();
  setupSidebarToggle();

  $(document)
    .ajaxStart(() => $("#wait").show())
    .ajaxComplete(() => $("#wait").hide());

  // Keep displaying the saved picture until the API accepts a new upload.
  $("#image").on("change", function () {
    const error = getProfileImageError(this.files[0]);
    this.setCustomValidity(error);
    $("#imageError").text(error);
  });

  // --- Upload Profile Image ---
  $("#account-form").on("submit", function (e) {
    e.preventDefault();

    const input = $("#image")[0];
    const error = getProfileImageError(input.files[0]);
    input.setCustomValidity(error);
    $("#imageError").text(error);
    if (error) {
      input.reportValidity();
      return;
    }

    const fd = new FormData(this);
    const $button = $("#editProfilePic");

    // Disable button while uploading
    $button.prop("disabled", true).text("Uploading...");

    $.ajax({
      url: `${ip}/api/updateImageAccount/${$("#user_id").val()}`,
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
      },
      data: fd,
      processData: false,
      contentType: false,

      success: function (res) {
        if (res.status === 200) {
          Swal.fire({
            icon: "success",
            title: "Profile Saved",
            text: "Your profile picture has been updated.",
          }).then(() => {
            location.reload();
          });
        }
      },

      error: function (xhr) {
        const imageError = xhr.responseJSON?.errors?.image?.[0];
        $("#imageError").text(imageError || "");
        Swal.fire({
          icon: "error",
          title: "Error Uploading Profile Picture",
          text:
            imageError ||
            xhr.responseJSON?.msg ||
            xhr.responseJSON?.message ||
            "Unable to upload your profile picture.",
        });
      },

      complete: function () {
        // Restore button whether upload succeeds or fails
        $button.prop("disabled", false).text("Upload Profile Picture");
      },
    });
  });

  // --- Toggle Password Visibility ---
  $(".togglePassword").on("click", function () {
    const $targetInput = $($(this).data("target"));
    const $icon = $(this).find("i");

    const newType =
      $targetInput.attr("type") === "password" ? "text" : "password";
    $targetInput.attr("type", newType);

    $icon.toggleClass("fa-eye fa-eye-slash");
  });

  // --- Adding Address ---
  $("#locationForm").on("submit", function (e) {
    e.preventDefault();

    const fd = new FormData(this);
    $("#createLocation").text("Adding...");

    $.ajax({
      url: `${ip}/api/location`,
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
      },
      data: fd,
      processData: false,
      contentType: false,
      success: function () {
        Swal.fire({
          icon: "success",
          title: "Address Added Successfully",
          showConfirmButton: false,
        }).then(() => {
          $("#createLocation").text("Add");
          $("#locationForm")[0].reset();
          location.reload();
        });
      },
      error: function (xhr) {
        Swal.fire({
          icon: "error",
          title: "Error Adding Address",
          text: xhr.responseText,
        });
      },
    });
  });

  // --- Fetch Address Handlers ---
  $(document).on("click", ".editAddress", function (e) {
    e.preventDefault();

    const addressId = $(this).data("id");
    $("#location_id").val(addressId);

    // console.log("Edit address:", addressId);

    $.ajax({
      url: `${ip}/api/location/${addressId}`,
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
      },
      success: function (res) {
        // console.log("Address data:", res);

        const data = res;

        // Populate modal form fields
        $("#editPurok").val(data.purok);
        $("#editBarangay").val(data.barangay);
        $("#editCity").val(data.city);
        $("#editProvince").val(data.province);
        $("#editZipcode").val(data.zipcode);
      },
      error: function (xhr) {
        Swal.fire({
          icon: "error",
          title: "Error Fetching Address",
          text: xhr.responseText,
        });
      },
    });
  });

  // --- Update Address Handler ---
  $("#editLocationForm").submit(function (e) {
    e.preventDefault();

    const fd = new FormData(this);

    $("#editLocation").prop("disabled", true).text("Updating...");

    $.ajax({
      url: `${ip}/api/location/${$("#location_id").val()}`,
      method: "POST",
      headers: {
        Authorization: "Bearer " + token,
        Accept: "application/json",
      },
      data: fd,
      processData: false,
      contentType: false,
      success: function (res) {
        console.log("Location updated successfully:", res);
        if (res.status === 200) {
          Swal.fire({
            icon: "success",
            title: "Location Updated Successfully",
            text: "Your location has been updated.",
            showConfirmButton: false,
          }).then(() => {
            $("#editLocation").text("Update");
            $("#editLocationForm")[0].reset(); // Reset the form
            location.reload(); // Reload the page to see changes
          });
        }
      },
      error: function (xhr) {
        Swal.fire({
          icon: "error",
          title: "Error Updating Location",
          text: xhr.responseText,
        });
      },
      complete: function () {
        $("#editLocation").prop("disabled", false).text("Edit");
      },
    });
  });

  // --- Set as Default Address Handler ---
  $(document).on("click", ".setDefault", function (e) {
    e.preventDefault();

    const addressId = $(this).data("id");
    // $("#locationId").val(addressId);

    // Add loading state to the button
    const $button = $(this);
    $button.prop("disabled", true).text("Setting...");

    // AJAX call to set as default (adjust endpoint/method as per your API)
    $.ajax({
      url: `${ip}/api/location/${addressId}/setDefaultAddress`,
      method: "PUT",
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${token}`,
      },
      success: function () {
        // Update UI instantly
        $(".default-badge").remove();
        $(".setDefault").prop("disabled", false).text("Set as default");
        $(".deleteAddress").show(); // Show delete for all non-defaults

        // Apply changes to selected address
        $button
          .closest(".addressCard")
          .find(".mt-2.d-flex")
          .prepend('<span class="default-badge">Default</span>');

        // $button.text("Default").prop("disabled", true);
        // $button.closest(".addressCard").find(".deleteAddress").hide();

        // Disable this button (default one)
        $button.prop("disabled", true).text("Default");

        // Hide delete button for default address
        // $button.closest(".addressCard").find(".deleteAddress").hide();

        // Toast notification
        showToast("Address set as default successfully!", "success");

        setTimeout(function () {
          window.location.reload();
        }, 1000);
      },
      error: function (xhr) {
        console.error("Error setting default address:", xhr);
        showToast("Failed to set default address. Please try again.", "danger");
      },
      complete: function () {
        $button.prop("disabled", false).text("Set as default");
      },
    });
  });

  $(document).on("click", ".deleteAddress", function (e) {
    e.preventDefault();
    const addressId = $(this).data("id");

    Swal.fire({
      title: "Are you sure?",
      text: "This action cannot be undone!",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Yes, delete it!",
    }).then((res) => {
      if (res.isConfirmed) {
        $.ajax({
          url: `${ip}/api/location/${addressId}`,
          method: "DELETE",
          headers: {
            Accept: "application/json",
            Authorization: `Bearer ${token}`,
          },
          success: function (response) {
            Swal.fire(
              "Deleted!",
              response.msg || "Address deleted successfully.",
              "success",
            ).then(() => {
              location.reload();
            });
          },
        });
      }
    });
  });

  // ==========================
  // Update Own Account
  // ==========================
  const $nameFields = $("#first_name, #middle_name, #last_name");

  function showFullnameError(message) {
    $("#fullnameError").text(message);
    $nameFields.addClass("is-invalid").attr("aria-invalid", "true");
  }

  $("#signupForm").on("submit", function (e) {
    e.preventDefault();

    const username = $("#username").val().trim();
    const phoneNumber = $("#phone_number").val().trim();
    const first = $("#first_name").val();
    const middle = $("#middle_name").val();
    const last = $("#last_name").val();
    const password = $("#password").val();
    const passwordConfirmation = $("#password_confirmation").val();
    const currentPassword = $("#current_password").val();

    // Clear old error messages
    $(".error-message").text("");
    $nameFields.removeClass("is-invalid").attr("aria-invalid", "false");

    if (!username || !phoneNumber) {
      Swal.fire({
        icon: "warning",
        title: "Missing Information",
        text: "Please complete all required fields.",
      });
      return;
    }

    if (!loadedProfileName) {
      showFullnameError("Wait for your account to load or refresh the page.");
      return;
    }

    // Omit all name keys on unrelated saves, including edits that were undone.
    const data = { username, phone_number: phoneNumber };
    if (
      (loadedProfileName.legacy && $("#confirmName").prop("checked")) ||
      first !== loadedProfileName.first ||
      middle !== loadedProfileName.middle ||
      last !== loadedProfileName.last
    ) {
      const firstName = first.trim();
      const middleName = middle.trim();
      const lastName = last.trim();
      const fullname = [firstName, middleName, lastName].filter(Boolean).join(" ");

      let invalidName = false;
      if (!firstName) {
        $("#first_nameError").text("Please enter a first name.");
        $("#first_name").addClass("is-invalid").attr("aria-invalid", "true");
        invalidName = true;
      }
      if (!lastName) {
        $("#last_nameError").text("Please enter a last name.");
        $("#last_name").addClass("is-invalid").attr("aria-invalid", "true");
        invalidName = true;
      }
      // Match registration's Unicode code point count, including separators.
      if ([...fullname].length > 255) {
        showFullnameError("Full name must not exceed 255 characters.");
        invalidName = true;
      }
      if (invalidName) return;
      data.first_name = firstName;
      data.middle_name = middleName || null;
      data.last_name = lastName;
    }

    // If either password field is used, both must match
    if (password || passwordConfirmation) {
      if (!currentPassword) {
        $("#current_passwordError").text("Please enter your current password.");
        return;
      }

      if (password.length < 8) {
        $("#passwordError").text("Password must be at least 8 characters.");
        return;
      }

      if (password !== passwordConfirmation) {
        $("#password_confirmationError").text("Passwords do not match.");
        return;
      }
    }

    // Only send password when user actually entered a new one
    if (password) {
      data.current_password = currentPassword;
      data.password = password;
      data.password_confirmation = passwordConfirmation;
    }

    const $button = $("#updateAccountInfo");

    $button.prop("disabled", true).text("Updating...");

    $.ajax({
      url: `${ip}/api/account/profile`,
      type: "PUT",
      contentType: "application/json",

      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${token}`,
      },

      data: JSON.stringify(data),

      success: function (res) {
        if (res.user) populateProfileName(res.user);
        // Username may have changed, so update the cookie
        if (res.user && res.user.username) {
          $.cookie("username", res.user.username, {
            expires: 1,
            path: "/",
          });
        }

        $("#current_password").val("");
        $("#password").val("");
        $("#password_confirmation").val("");

        Swal.fire({
          icon: "success",
          title: "Profile Updated",
          text: res.msg || "Your profile has been updated successfully.",
        }).then(() => {
          window.location.reload();
        });
      },

      error: function (xhr) {
        if (xhr.status === 422 && xhr.responseJSON?.errors) {
          const errors = xhr.responseJSON.errors;

          if (errors.username) {
            $("#usernameError").text(errors.username[0]);
          }

          if (errors.phone_number) {
            $("#phone_numberError").text(errors.phone_number[0]);
          }

          for (const field of ["first_name", "middle_name", "last_name"]) {
            if (errors[field]) {
              $(`#${field}Error`).text(errors[field][0]);
              $(`#${field}`).addClass("is-invalid").attr("aria-invalid", "true");
            }
          }
          if (errors.fullname) {
            showFullnameError(errors.fullname[0]);
          }

          if (errors.current_password) {
            $("#current_passwordError").text(errors.current_password[0]);
          }

          if (errors.password) {
            $("#passwordError").text(errors.password[0]);
          }

          return;
        }

        const msg =
          xhr.responseJSON?.msg ||
          xhr.responseJSON?.message ||
          "Unable to update your profile.";

        Swal.fire({
          icon: "error",
          title: "Update Failed",
          text: msg,
        });
      },

      complete: function () {
        $button.prop("disabled", false).text("Update Account");
      },
    });
  });

  /* -----------------------------
     LOGOUT HANDLER
  ----------------------------- */
  $("#logout").click((e) => {
    e.preventDefault();

    function clearAuthCookies() {
      const authCookies = [
        "token",
        "username",
        "role",
        "user_id",
        "profileImage",
      ];

      authCookies.forEach((cookie) => {
        // Remove cookies created with path "/"
        $.removeCookie(cookie, { path: "/" });

        // Also remove older cookies that may not have an explicit path
        $.removeCookie(cookie);
      });
    }

    function logoutFromServer() {
      $.ajax({
        url: `${ip}/api/logout`,
        type: "POST",

        headers: {
          Authorization: `Bearer ${token}`,
        },

        data: {
          token: token,
        },

        success: () => {
          clearAuthCookies();

          Swal.fire({
            icon: "success",
            title: "Logout Successful",
          }).then(() => {
            window.location.replace("login.html");
          });
        },

        error: (res) => {
          // Even if the backend token is already invalid,
          // clear the local login session.
          const msg =
            res.responseJSON?.msg ||
            "Your session has ended. Please log in again.";

          clearAuthCookies();

          Swal.fire({
            icon: "warning",
            title: "Logged Out",
            text: msg,
          }).then(() => {
            window.location.replace("login.html");
          });
        },
      });
    }

    // Explicit logout should remove the browser's FCM token.
    if (typeof removeFcmTokenFromServer === "function") {
      removeFcmTokenFromServer(function () {
        logoutFromServer();
      });
    } else {
      logoutFromServer();
    }
  });
});
