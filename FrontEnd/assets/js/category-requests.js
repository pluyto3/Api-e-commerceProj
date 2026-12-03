(function ($) {
  "use strict";

  $(function () {
    const panel = document.getElementById("categoryRequestsPanel");
    const form = document.getElementById("categoryRequestForm");
    if (!panel || !form || !window.APP_CONFIG?.API_BASE_URL) return;

    const el = (id) => document.getElementById(id);
    const nameInput = el("categoryRequestName");
    const descriptionInput = el("categoryRequestDescription");
    const submitButton = el("categoryRequestSubmit");
    const message = el("categoryRequestMessage");
    const history = el("categoryRequestHistory");
    const historyStatus = el("categoryRequestHistoryStatus");
    const pagination = el("categoryRequestPagination");
    const previous = el("categoryRequestPrevious");
    const next = el("categoryRequestNext");
    const pageLabel = el("categoryRequestPage");
    const back = el("categoryRequestBack");
    let identity = null;
    let generation = 0;
    let historySequence = 0;
    let currentPage = 1;
    let lastPage = 1;
    let submitting = false;
    let transition = false;
    let returnModal = null;
    let returnFocus = null;
    let productViewState = null;

    function readSession() {
      const token = $.cookie("token") || "";
      const username = $.cookie("username") || "";
      const role = String($.cookie("role") || "").trim().toLowerCase();
      return { token, username, role, valid: Boolean(token && username && role === "seller") };
    }

    function clearErrors() {
      el("categoryRequestNameError").textContent = "";
      el("categoryRequestDescriptionError").textContent = "";
      nameInput.removeAttribute("aria-invalid");
      descriptionInput.removeAttribute("aria-invalid");
    }

    function clearHistory() {
      history.replaceChildren();
      historyStatus.textContent = "";
      pagination.classList.add("d-none");
      currentPage = 1;
      lastPage = 1;
    }

    function restoreProductView(session) {
      if (!productViewState) return;
      productViewState.forEach(({ node, hidden }) => node.classList.toggle("d-none", hidden));
      if (!session.valid) el("addProductSection").classList.add("d-none");
      productViewState = null;
    }

    function syncSession() {
      const session = readSession();
      const key = JSON.stringify([session.token, session.username, session.role]);
      if (key !== identity) {
        restoreProductView(session);
        identity = key;
        generation++;
        historySequence++;
        clearHistory();
        form.reset();
        nameInput.setCustomValidity("");
        clearErrors();
        message.textContent = "";
        submitting = false;
        submitButton.disabled = false;
        nameInput.disabled = false;
        descriptionInput.disabled = false;
        submitButton.textContent = "Submit Request";
        panel.classList.add("d-none");
        returnModal = null;
        returnFocus = null;
        transition = false;
      }
      document.querySelectorAll(".category-request-seller").forEach((node) => {
        node.classList.toggle("d-none", !session.valid);
      });
      return session;
    }

    function isCurrent(expectedGeneration) {
      const session = syncSession();
      return session.valid && generation === expectedGeneration;
    }

    function addText(parent, tag, text, className) {
      const node = document.createElement(tag);
      if (className) node.className = className;
      node.textContent = text;
      parent.appendChild(node);
      return node;
    }

    function displayDate(value) {
      if (!value) return "Not available";
      const date = new Date(value);
      return Number.isNaN(date.getTime()) ? "Not available" : date.toLocaleDateString();
    }

    function renderHistory(items) {
      history.replaceChildren();
      items.forEach((item) => {
        const card = document.createElement("article");
        card.className = "border rounded p-3 mb-2 text-break";
        addText(card, "h4", String(item.proposed_name || "Unnamed request"), "h6");
        if (item.description) addText(card, "p", String(item.description), "mb-2");
        addText(card, "p", "Status: " + String(item.status || "Unknown"), "mb-1");
        addText(card, "p", "Submitted: " + displayDate(item.created_at), "mb-1 text-muted");
        addText(card, "p", "Last updated: " + displayDate(item.updated_at), "mb-0 text-muted");
        history.appendChild(card);
      });
    }

    function historyError(xhr) {
      if (xhr.status === 401) return "Your session is not valid. Please sign in again.";
      if (xhr.status === 403) return "An active seller account is required to view requests.";
      if (xhr.status === 429) return "Too many requests. Please wait and refresh history.";
      return "History is unavailable. Please refresh history later.";
    }

    function loadHistory(page) {
      const session = syncSession();
      if (!session.valid) return;
      const requestedPage = Number.isSafeInteger(page) && page > 0 ? page : 1;
      const expectedGeneration = generation;
      const sequence = ++historySequence;
      history.replaceChildren();
      pagination.classList.add("d-none");
      historyStatus.textContent = "Loading category requests...";
      $.ajax({
        url: window.APP_CONFIG.API_BASE_URL + "/api/category-requests/mine",
        method: "GET",
        data: { page: requestedPage },
        dataType: "json",
        timeout: 15000,
        headers: { Authorization: "Bearer " + session.token, Accept: "application/json" },
        success: function (response) {
          if (!isCurrent(expectedGeneration) || sequence !== historySequence) return;
          const pageNumber = Number(response?.current_page);
          const pageCount = Number(response?.last_page);
          if (!Array.isArray(response?.data) || response.data.some((item) => !item || typeof item !== "object") ||
              !Number.isSafeInteger(pageNumber) || pageNumber < 1 ||
              !Number.isSafeInteger(pageCount) || pageCount < 1 || pageNumber > pageCount) {
            historyStatus.textContent = "History is unavailable. Please refresh history later.";
            return;
          }
          currentPage = pageNumber;
          lastPage = pageCount;
          renderHistory(response.data);
          historyStatus.textContent = response.data.length ? "" : "No category requests found.";
          pageLabel.textContent = "Page " + currentPage + " of " + lastPage;
          previous.disabled = currentPage <= 1;
          next.disabled = currentPage >= lastPage;
          pagination.classList.toggle("d-none", lastPage <= 1);
        },
        error: function (xhr) {
          if (!isCurrent(expectedGeneration) || sequence !== historySequence) return;
          clearHistory();
          historyStatus.textContent = historyError(xhr);
        },
      });
    }

    function showPanel() {
      if (!productViewState) {
        productViewState = ["productSummarySection", "addProductSection", "productListSection"].map((id) => {
          const node = el(id);
          const hidden = node.classList.contains("d-none");
          node.classList.add("d-none");
          return { node, hidden };
        });
      }
      panel.classList.remove("d-none");
      back.textContent = returnModal ? "Back to Product" : "Back to Products";
      panel.focus();
      loadHistory(1);
    }

    function openPanel(button, modal) {
      if (!syncSession().valid || transition) return;
      returnFocus = button;
      returnModal = modal;
      if (!modal) {
        showPanel();
        return;
      }
      transition = true;
      const expectedGeneration = generation;
      $(modal).one("hidden.bs.modal", function () {
        transition = false;
        if (isCurrent(expectedGeneration)) showPanel();
      });
      $(modal).modal("hide");
    }

    el("requestCategoryFromCreate").addEventListener("click", function () {
      openPanel(this, el("productModal"));
    });
    el("requestCategoryFromEdit").addEventListener("click", function () {
      openPanel(this, el("editProductModal"));
    });
    el("openMyCategoryRequests").addEventListener("click", function () {
      openPanel(this, null);
    });
    back.addEventListener("click", function () {
      const session = syncSession();
      if (!session.valid || transition) return;
      panel.classList.add("d-none");
      restoreProductView(session);
      const modal = returnModal;
      const focusTarget = returnFocus;
      returnModal = null;
      returnFocus = null;
      if (modal) {
        transition = true;
        const expectedGeneration = generation;
        $(modal).one("shown.bs.modal", function () {
          transition = false;
          if (isCurrent(expectedGeneration) && focusTarget) focusTarget.focus();
        });
        $(modal).modal("show");
      } else if (focusTarget) {
        focusTarget.focus();
      }
    });

    function fieldError(field, text) {
      const input = field === "name" ? nameInput : descriptionInput;
      const target = field === "name" ? el("categoryRequestNameError") : el("categoryRequestDescriptionError");
      input.setAttribute("aria-invalid", "true");
      target.textContent = text;
    }

    nameInput.addEventListener("input", () => nameInput.setCustomValidity(""));
    nameInput.addEventListener("change", () => nameInput.setCustomValidity(""));
    form.addEventListener("reset", () => nameInput.setCustomValidity(""));

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      const session = syncSession();
      if (!session.valid || submitting) return;
      clearErrors();
      message.textContent = "";
      const name = nameInput.value.replace(/\s+/gu, " ").trim();
      const description = descriptionInput.value;
      nameInput.setCustomValidity("");
      if (!name) {
        // Empty values use required; nonempty whitespace needs a custom constraint.
        if (nameInput.value) nameInput.setCustomValidity("Enter a category name containing more than whitespace.");
        nameInput.reportValidity();
        return;
      }
      let invalid = false;
      if (Array.from(name).length > 120) {
        fieldError("name", "Enter a category name of up to 120 characters.");
        invalid = true;
      }
      if (Array.from(description).length > 1000) {
        fieldError("description", "Description must be at most 1,000 characters.");
        invalid = true;
      }
      if (invalid) {
        message.textContent = "Please correct the highlighted fields.";
        (nameInput.getAttribute("aria-invalid") ? nameInput : descriptionInput).focus();
        return;
      }

      submitting = true;
      submitButton.disabled = true;
      nameInput.disabled = true;
      descriptionInput.disabled = true;
      submitButton.textContent = "Submitting...";
      const expectedGeneration = generation;
      $.ajax({
        url: window.APP_CONFIG.API_BASE_URL + "/api/category-requests",
        method: "POST",
        data: JSON.stringify({ name, description: description || null }),
        contentType: "application/json",
        dataType: "json",
        timeout: 15000,
        headers: { Authorization: "Bearer " + session.token, Accept: "application/json" },
        success: function (response, _status, xhr) {
          if (!isCurrent(expectedGeneration)) return;
          if (xhr.status !== 201) {
            message.textContent = "Submission outcome is uncertain. Refresh history before deciding whether to retry.";
            return;
          }
          form.reset();
          clearErrors();
          message.textContent = "Category request submitted. It is awaiting review.";
          loadHistory(1);
        },
        error: function (xhr) {
          if (!isCurrent(expectedGeneration)) return;
          if (xhr.status === 422) {
            const errors = xhr.responseJSON?.errors || {};
            ["name", "description"].forEach((field) => {
              if (Array.isArray(errors[field]) && typeof errors[field][0] === "string") fieldError(field, errors[field][0]);
            });
            message.textContent = "Please check your request and try again.";
          } else if (xhr.status === 401) {
            message.textContent = "Your session is not valid. Please sign in again.";
            clearHistory();
            historySequence++;
          } else if (xhr.status === 403) {
            message.textContent = "An active seller account is required to submit requests.";
            clearHistory();
            historySequence++;
          } else if (xhr.status === 429) {
            const retryAfter = xhr.getResponseHeader?.("Retry-After");
            message.textContent = /^\d+$/.test(retryAfter || "")
              ? "Too many attempts. Please wait " + retryAfter + " seconds before trying again."
              : "Too many attempts. Please wait before trying again.";
          } else {
            message.textContent = "Submission outcome is uncertain. Refresh history before deciding whether to retry.";
          }
        },
        complete: function () {
          if (!isCurrent(expectedGeneration)) return;
          submitting = false;
          submitButton.disabled = false;
          nameInput.disabled = false;
          descriptionInput.disabled = false;
          submitButton.textContent = "Submit Request";
        },
      });
    });

    el("categoryRequestRefresh").addEventListener("click", () => loadHistory(1));
    previous.addEventListener("click", () => { if (currentPage > 1) loadHistory(currentPage - 1); });
    next.addEventListener("click", () => { if (currentPage < lastPage) loadHistory(currentPage + 1); });
    window.addEventListener("focus", syncSession);
    window.addEventListener("pageshow", syncSession);
    document.addEventListener("visibilitychange", syncSession);
    // Cookies have no cross-browser change event; also check while this page stays open.
    window.setInterval(syncSession, 1000);
    syncSession();
  });
})(jQuery);
