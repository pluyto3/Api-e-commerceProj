$(document).ready(function () {
  $(document).ajaxStart(function () {
    $("#wait").css("display", "block");
  });

  $(document).ajaxComplete(function () {
    $("#wait").css("display", "none");
  });

  $("#signupForm").on("submit", function (e) {
    e.preventDefault();

    if (!window.APP_CONFIG?.API_BASE_URL) {
      console.error("APP_CONFIG is missing.");

      Swal.fire({
        title: "Configuration Error",
        text: "Unable to connect to the server. Please try again later.",
        icon: "error",
      });

      return;
    }

    const ip = window.APP_CONFIG.API_BASE_URL.replace(/\/$/, "");

    var usr = $("#username").val().trim();
    var email = $("#email").val().trim();
    var phoneNum = $("#phone_number").val().trim();
    var pwd = $("#password").val();
    var confirmPwd = $("#password_confirmation").val();
    var firstName = $("#first_name").val().trim();
    var middleName = $("#middle_name").val().trim();
    var lastName = $("#last_name").val().trim();
    var fnm = [firstName, middleName, lastName].filter(Boolean).join(" ");
    var role = $("#role").val();

    $(".error-message").text("");
    $(".form-control").removeClass("is-invalid");

    let invalidName = false;
    if (!firstName) {
      $("#first_nameError").text("Please enter a first name.");
      $("#first_name").addClass("is-invalid");
      invalidName = true;
    }
    if (!lastName) {
      $("#last_nameError").text("Please enter a last name.");
      $("#last_name").addClass("is-invalid");
      invalidName = true;
    }
    // Count Unicode code points, matching the backend string-length limit.
    if ([...fnm].length > 255) {
      $("#fullnameError").text("Full name must not exceed 255 characters.");
      $("#first_name, #middle_name, #last_name").addClass("is-invalid");
      invalidName = true;
    }
    if (invalidName) return;

    if (!usr) {
      $("#usernameError").text("Please enter a username.");
      return;
    }

    $.ajax({
      type: "POST",
      url: `${ip}/api/register`,
      contentType: "application/json",

      headers: {
        Accept: "application/json",
      },

      data: JSON.stringify({
        username: usr,
        email: email,
        phone_number: phoneNum,
        password: pwd,
        password_confirmation: confirmPwd,
        first_name: firstName,
        middle_name: middleName || null,
        last_name: lastName,
        role: role,
      }),

      success: function (res) {
        $(".error-message").text("");
        $(".form-control").removeClass("is-invalid");

        $("#signupForm")[0].reset();

        const emailFailed = res.verification_email_sent === false;
        Swal.fire({
          title: emailFailed ? "Account Created" : "Successfully Registered",
          text: emailFailed
            ? res.msg || "Your account was created, but the verification email could not be sent. Use Resend Verification Email on the login page."
            : "Registration successful. Please check your email for verification.",
          icon: emailFailed ? "warning" : "success",
        }).then(() => {
          window.location.replace("login.html");
        });
      },

      error: function (xhr) {
        $(".error-message").text("");
        $(".form-control").removeClass("is-invalid");

        if (xhr.status === 422 && xhr.responseJSON?.errors) {
          const errors = xhr.responseJSON.errors;

          Object.keys(errors).forEach((field) => {
            const message = errors[field][0];

            if (
              field === "password" &&
              message.toLowerCase().includes("confirmation")
            ) {
              $("#password_confirmationError").text(message);
              $("#password_confirmation").addClass("is-invalid");
            } else if (field === "fullname") {
              $("#fullnameError").text(message);
              $("#first_name, #middle_name, #last_name").addClass("is-invalid");
            } else {
              $(`#${field}Error`).text(message);
              $(`#${field}`).addClass("is-invalid");
            }
          });
        } else {
          Swal.fire({
            title: "Registration Failed",
            text:
              xhr.responseJSON?.msg ||
              xhr.responseJSON?.message ||
              "Unable to register. Please try again.",
            icon: "error",
          });
        }
      },
    });
  });
});
