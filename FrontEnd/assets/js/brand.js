/* ================================
   GLOBAL VARIABLES
================================ */
// const ip = "https://api.hanzgo.me";

if (!window.APP_CONFIG?.API_BASE_URL) {
  throw new Error("APP_CONFIG is missing. Load config.js before brand.js.");
}

const ip = window.APP_CONFIG.API_BASE_URL;

let token = null;
let usr = null;
let role = null;
let profileImage = null;
let currentUserId = null;
let brandsCache = [];
let sellerLookup = {};
let activeBrandFilter = "all";
let brandSearchTerm = "";

const brandImageBaseUrl = `${ip}/FrontEnd/assets/img/brand`;

function getBrandImageUrl(imageName) {
  return imageName
    ? `${brandImageBaseUrl}/${imageName}`
    : "assets/img/back.jpg";
}

function normalizeBrandStatus(status) {
  return String(status || "pending").toLowerCase();
}

function getBrandStatusBadgeClass(status) {
  const normalizedStatus = normalizeBrandStatus(status);

  if (normalizedStatus === "approved") return "badge-success";
  if (normalizedStatus === "rejected") return "badge-danger";
  if (normalizedStatus === "pending") return "badge-warning";

  return "badge-secondary";
}

function getStatusBadge(status) {
  const normalizedStatus = normalizeBrandStatus(status);

  const labels = {
    pending: "Pending",
    approved: "Approved",
    rejected: "Rejected",
  };

  const label = labels[normalizedStatus] || normalizedStatus || "N/A";

  return `
    <span class="badge ${getBrandStatusBadgeClass(normalizedStatus)} brand-status-badge">
      ${label}
    </span>
  `;
}

function isBrandActive(value) {
  return value === true || value === 1 || value === "1";
}

function getBrandActivityBadge(value) {
  if (isBrandActive(value)) {
    return `
      <span class="badge badge-success">
        ACTIVE
      </span>
    `;
  }

  return `
    <span class="badge badge-secondary">
      DEACTIVATED
    </span>
  `;
}

function formatBrandDate(dateValue) {
  if (!dateValue) return "N/A";
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return dateValue;
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function getAjaxErrorMessage(xhr, fallback = "Request failed") {
  if (xhr?.status === 0) {
    return `Cannot connect to API server (${ip}).`;
  }

  return (
    xhr?.responseJSON?.msg ||
    xhr?.responseJSON?.message ||
    xhr?.statusText ||
    fallback
  );
}

function cacheSeller(brand) {
  const sellerId = brand?.seller?.user_id || brand?.seller_id;
  const sellerUsername =
    brand?.seller?.username || brand?.seller_username || brand?.seller_name;

  if (sellerId && sellerUsername) {
    sellerLookup[String(sellerId)] = sellerUsername;
  }
}

function getBrandSellerDisplayName(brand) {
  return (
    brand?.seller?.username ||
    brand?.seller?.fullname ||
    brand?.seller_username ||
    brand?.seller_name ||
    sellerLookup[String(brand?.seller_id || "")] ||
    "N/A"
  );
}

function getBrandSellerId(brand) {
  return (
    brand?.seller?.user_id || brand?.seller?.id || brand?.seller_id || null
  );
}

function getBrandSellerUsername(brand) {
  const sellerId = getBrandSellerId(brand);
  return (
    brand?.seller?.username ||
    brand?.seller_username ||
    sellerLookup[String(sellerId || "")] ||
    brand?.seller_name ||
    null
  );
}

function isBrandOwnedByCurrentSeller(brand) {
  if (role !== "seller") return true;
  if (!usr) return false;

  const sellerId = getBrandSellerId(brand);
  if (currentUserId && sellerId) {
    return String(sellerId) === String(currentUserId);
  }

  const sellerUsername = getBrandSellerUsername(brand);
  if (!sellerUsername) return false;
  return sellerUsername.toLowerCase() === usr.toLowerCase();
}

function filterBrandsForRole(brands) {
  if (role !== "seller") return brands;
  return brands.filter(isBrandOwnedByCurrentSeller);
}

function loadSellerLookup() {
  $.ajax({
    url: `${ip}/api/sellers`,
    method: "GET",
    headers: {
      Accept: "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    success: function (res) {
      const sellers = res?.sellers ?? res?.data ?? res;
      if (!Array.isArray(sellers)) return;

      sellers.forEach((seller) => {
        if (seller?.user_id && seller?.username) {
          sellerLookup[String(seller.user_id)] = seller.username;
        }
      });
    },
    error: function (xhr) {
      console.error("Failed to load seller lookup:", xhr?.responseText || xhr);
    },
  });
}

function populateBrandApprovedDetailsModal(
  brand,
  modalSelector = "#brandApprovedDetailsModal",
) {
  if (!brand) return;
  const $modal = $(modalSelector);
  if (!$modal.length) return;

  const status = normalizeBrandStatus(brand.status || brand.approval_status);
  cacheSeller(brand);
  const seller = getBrandSellerDisplayName(brand);
  const description = brand.description || "N/A";
  const rejectionReason = brand.approval_reason || "";
  const submittedDate =
    brand.created_at || brand.submitted_at || brand.updated_at || null;
  const imageUrl = getBrandImageUrl(brand.image);
  const brandId = brand.brand_id || brand.id || "";

  $modal.attr("data-brand-id", brandId);
  $modal.attr("data-brand-status", status);

  $modal.find(".brand-detail-id").text(brandId || "N/A");
  $modal.find(".brand-detail-name").text(brand.name || "N/A");
  $modal.find(".brand-detail-seller").text(seller);
  $modal.find(".brand-detail-description").text(description);
  const $reasonWrap = $modal.find(".brand-detail-reason-wrap");
  const $reasonText = $modal.find(".brand-detail-reason");

  if (status === "rejected") {
    $reasonText.text(rejectionReason || "No rejection reason was provided.");
    $reasonWrap.show();
  } else {
    $reasonText.text("");
    $reasonWrap.hide();
  }

  if (modalSelector === "#brandApprovedDetailsModal") {
    const title =
      status === "rejected"
        ? "Rejected Brand Details"
        : status === "approved"
          ? "Approved Brand Details"
          : "Brand Details";

    $modal.find(".modal-title").text(title);
  }

  $modal.find(".brand-detail-date").text(formatBrandDate(submittedDate));
  $modal
    .find(".brand-detail-status")
    .removeClass("badge-success badge-danger badge-warning badge-secondary")
    .addClass(getBrandStatusBadgeClass(status))
    .text(status.toUpperCase());

  $modal
    .find(".brand-detail-image")
    .off("error")
    .attr("src", imageUrl)
    .on("error", function () {
      $(this).off("error").attr("src", "assets/img/back.jpg");
    });

  if (modalSelector === "#brandApprovalModal") {
    const isPending = status === "pending";
    const isAdmin = role === "admin";
    const canModerate = isAdmin && isPending;

    $modal
      .find("#approveBrandBtn, #rejectBrandBtn")
      .prop("disabled", !canModerate)
      .toggle(canModerate);
    $modal.find("#cancelBrandBtn").text(canModerate ? "Cancel" : "Close");
  }

  if (modalSelector === "#brandApprovedDetailsModal") {
    const canRejectApproved = role === "admin" && status === "approved";

    $modal
      .find("#rejectApprovedBrandBtn")
      .prop("disabled", !canRejectApproved)
      .toggle(canRejectApproved);
    $modal
      .find("#closeApprovedBrandBtn")
      .text(canRejectApproved ? "Cancel" : "Close");
  }
}

// =======================================
// User Session Handling
// =======================================
function load_user() {
  usr = $.cookie("username");
  token = $.cookie("token");
  role = $.cookie("role");
  profileImage = $.cookie("profileImage");

  // DOM elements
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
  const $addBrandSection = $("#addBrandSection");
  const $addBrandButton = $addBrandSection.find(".add_brand");
  const $sidebarAccounts = $("#sidebarAccounts");
  const $sidebarSupportInbox = $("#sidebarSupportInbox");

  // No session → show login/register
  if (!usr || !token) {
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
    $addBrandSection.addClass("d-none");
    $addBrandButton.hide();
    $sidebarAccounts.hide();
    $sidebarSupportInbox.hide();
    return;
  }

  // Session exists → update UI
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

  // Role-based access
  if (role === "admin" || role === "seller") {
    $adminDashboard.show();
  } else {
    $adminDashboard.hide();
  }

  // Creation is authorized for sellers and administrators by the API.
  if (role === "seller" || role === "admin") {
    $addBrandSection.removeClass("d-none");
    $addBrandButton.show();
  } else {
    $addBrandSection.addClass("d-none");
    $addBrandButton.hide();
  }

  if (role === "seller") {
    $sidebarAccounts.hide();
  } else {
    $sidebarAccounts.show();
  }

  // Show "Support Inbox" only to admins
  if (role === "admin") {
    $sidebarSupportInbox.show();
  } else {
    $sidebarSupportInbox.hide();
  }
}

// =======================================
// Sidebar Toggle
// =======================================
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

// =======================================
// Brand Display Date
// =======================================
function getBrandDisplayDate(brand, status) {
  if (status === "approved") {
    return formatBrandDate(
      brand.approved_at || brand.updated_at || brand.created_at,
    );
  }

  if (status === "rejected") {
    return formatBrandDate(brand.updated_at || brand.created_at);
  }

  return formatBrandDate(
    brand.created_at || brand.submitted_at || brand.updated_at,
  );
}

// =======================================
// Brand Table Cell Renderers
// =======================================
function getBrandDescriptionCell(brand, status) {
  const description = brand.description || "N/A";

  if (status === "rejected") {
    const reason = brand.approval_reason || "No reason provided.";

    return `
      <div>${description}</div>
      <small class="text-danger font-weight-bold d-block mt-1">
        Reason: ${reason}
      </small>
    `;
  }

  return description;
}

// =======================================
// Brand Availability Cell
// =======================================
function getBrandAvailabilityCell(brand, status) {
  if (status === "pending") {
    return `<span class="text-muted">Awaiting Approval</span>`;
  }

  if (status !== "approved") {
    return `<span class="text-muted">N/A</span>`;
  }

  return getBrandActivityBadge(brand.is_active);
}

// =======================================
// Get Brand Action Buttons
// =======================================
function getBrandActionButtons(brand, status) {
  const brandId = brand.brand_id || brand.id || "";
  const active = isBrandActive(brand.is_active);
  const canManage = role === "admin" || (role === "seller" && isBrandOwnedByCurrentSeller(brand));

  const targetModal =
    status === "pending" ? "#brandApprovalModal" : "#brandApprovedDetailsModal";

  let buttons = `
    <button
      class="btn btn-sm btn-info view-brand"
      data-id="${brandId}"
      data-toggle="modal"
      data-target="${targetModal}">
      <i class="fas fa-eye"></i> View
    </button>
  `;

  if (role === "seller" && canManage && status === "pending") {
    buttons += `
      <button class="btn btn-sm btn-primary editBtn" data-id="${brandId}">
        <i class="fas fa-edit"></i> Edit
      </button>
    `;
  }

  if (role === "seller" && canManage && status === "approved") {
    buttons += `
      <button class="btn btn-sm btn-warning request-edit-btn" data-id="${brandId}">
        <i class="fas fa-edit"></i> Request Edit
      </button>
    `;
  }

  if (canManage && status === "approved") {
    if (active) {
      buttons += `
        <button
          class="btn btn-sm btn-danger toggle-brand-activity"
          data-id="${brandId}"
          data-action="deactivate">
          <i class="fas fa-ban"></i> Deactivate
        </button>
      `;
    } else {
      buttons += `
        <button
          class="btn btn-sm btn-success toggle-brand-activity"
          data-id="${brandId}"
          data-action="reactivate">
          <i class="fas fa-check-circle"></i> Reactivate
        </button>
      `;
    }
  }

  if (role === "seller" && canManage && status === "rejected") {
    buttons += `
      <button class="btn btn-sm btn-warning resubmit-brand-btn" data-id="${brandId}">
        <i class="fas fa-redo"></i> Edit & Resubmit
      </button>
    `;
  }

  if (canManage && brand.deletion_eligible === true) {
    buttons += `
      <button class="btn btn-sm btn-danger deleteBtn" data-id="${brandId}">
        <i class="fas fa-trash-alt"></i> Delete Permanently
      </button>
    `;
  }

  return buttons;
}

// =======================================
// Update Brand Summary Cards
// =======================================
function updateBrandSummaryCards(brands) {
  const visibleBrands = filterBrandsForRole(brands);

  const approvedCount = visibleBrands.filter((brand) => {
    return (
      normalizeBrandStatus(brand.status || brand.approval_status) === "approved"
    );
  }).length;

  const pendingCount = visibleBrands.filter((brand) => {
    return (
      normalizeBrandStatus(brand.status || brand.approval_status) === "pending"
    );
  }).length;

  const rejectedCount = visibleBrands.filter((brand) => {
    return (
      normalizeBrandStatus(brand.status || brand.approval_status) === "rejected"
    );
  }).length;

  $("#totalBrandsCount").text(visibleBrands.length);
  $("#approvedBrandsCount").text(approvedCount);
  $("#pendingBrandsCount").text(pendingCount);
  $("#rejectedBrandsCount").text(rejectedCount);
}

// =======================================
// Render Brands Table
// =======================================
function renderBrandsTable() {
  const visibleBrands = filterBrandsForRole(brandsCache);

  let filteredBrands =
    activeBrandFilter === "all"
      ? visibleBrands
      : visibleBrands.filter((brand) => {
          return (
            normalizeBrandStatus(brand.status || brand.approval_status) ===
            activeBrandFilter
          );
        });

  if (brandSearchTerm) {
    filteredBrands = filteredBrands.filter((brand) => {
      const searchableText = [
        brand.name,
        brand.description,
        brand.approval_reason,
        getBrandSellerDisplayName(brand),
        normalizeBrandStatus(brand.status || brand.approval_status),
      ]
        .join(" ")
        .toLowerCase();

      return searchableText.includes(brandSearchTerm);
    });
  }

  const $cards = $("#brandCards");
  $cards.empty();

  if (!filteredBrands.length) {
    $cards.html(`
      <div class="brand-empty-card">
        <i class="fas fa-box-open"></i>
        <h5>No brands found</h5>
        <p class="mb-0">
          There are no ${activeBrandFilter === "all" ? "" : activeBrandFilter} brands to display.
        </p>
      </div>
    `);
    return;
  }

  filteredBrands.forEach((brand) => {
    const status = normalizeBrandStatus(brand.status || brand.approval_status);
    const seller = getBrandSellerDisplayName(brand);
    const description = brand.description || "No description provided.";
    const date = getBrandDisplayDate(brand, status);
    const imageUrl = getBrandImageUrl(brand.image);
    const statusBadge = getStatusBadge(status);
    const availabilityBadge = getBrandAvailabilityCell(brand, status);
    const actionButtons = getBrandActionButtons(brand, status);

    let rejectionReason = "";

    if (status === "rejected") {
      rejectionReason = `
        <div class="brand-card-reason">
          <strong>Reason:</strong>
          ${brand.approval_reason || "No reason provided."}
        </div>
      `;
    }

    $cards.append(`
      <div class="brand-card-item">
        <div class="brand-card-image-wrap">
          <img
            src="${imageUrl}"
            alt="${brand.name || "Brand Image"}"
            class="brand-card-image"
            onerror="this.src='assets/img/back.jpg'" />
        </div>

        <div class="brand-card-content">
          <div class="brand-card-top">
            <div>
              <h4>${brand.name || "N/A"}</h4>
              <p class="brand-card-seller mb-0">
                Sold by ${seller}
              </p>
            </div>

            <div class="brand-card-badges">
              ${statusBadge}
              ${availabilityBadge}
            </div>
          </div>

          <p class="brand-card-description">
            ${description}
          </p>

          ${rejectionReason}

          <div class="brand-card-meta">
            <span>
              <i class="far fa-calendar-alt"></i>
              ${date}
            </span>
            <span>
              Brand ID: ${brand.brand_id || brand.id || "N/A"}
            </span>
          </div>

          <div class="brand-card-actions">
            ${actionButtons}
          </div>
        </div>
      </div>
    `);
  });
}

// =======================================
// Load Brands from API
// =======================================
function loadBrands() {
  $.ajax({
    url: `${ip}/api/brands`,
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/json",
    },
    success: function (res) {
      const brands = res.data ?? res;

      brandsCache = Array.isArray(brands) ? brands : [];
      brandsCache.forEach(cacheSeller);

      updateBrandSummaryCards(brandsCache);
      renderBrandsTable();
    },
    error: function (xhr) {
      console.error("Error fetching brands:", xhr);

      Swal.fire(
        "Error",
        getAjaxErrorMessage(xhr, "Failed to load brands"),
        "error",
      );
    },
  });
}

// =======================================
// Brand Status Filters
// =======================================
function setupBrandStatusFilters() {
  $(document).on(
    "click",
    ".brand-status-filter, .brand-summary-card",
    function () {
      activeBrandFilter =
        $(this).data("status") || $(this).data("brand-filter") || "all";

      $(".brand-status-filter")
        .removeClass("active btn-dark")
        .addClass("btn-outline-dark");

      $(`.brand-status-filter[data-status="${activeBrandFilter}"]`)
        .addClass("active btn-dark")
        .removeClass("btn-outline-dark");

      renderBrandsTable();
    },
  );
}

// =======================================
// Document Ready
// =======================================
$(document).ready(function () {
  // Initialize user session
  load_user();
  if (role === "admin") {
    loadSellerLookup();
  }
  setupSidebarToggle();
  setupBrandStatusFilters();
  loadBrands();

  // -------------------------------
  // Global AJAX Loading Animation
  // -------------------------------
  $(document)
    .ajaxStart(() => $("#wait").show())
    .ajaxComplete(() => $("#wait").hide());

  // -------------------------------
  // Load Navbar Profile Image
  // -------------------------------
  if (usr) {
    $.ajax({
      url: `${ip}/api/getAccount_username/${usr}`,
      type: "GET",
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${token}`,
      },
      dataType: "json",
      success: function (response) {
        const $navbarProfileImage = $("#navbarProfileImage");
        const $defaultProfileIcon = $("#defaultProfileIcon");
        currentUserId = response?.user_id || response?.id || null;

        if (response?.image) {
          $navbarProfileImage
            .attr("src", `${ip}/FrontEnd/assets/img/user/${response.image}`)
            .show();
          $defaultProfileIcon.hide();
        } else {
          $navbarProfileImage.hide();
          $defaultProfileIcon.show();
        }
      },
      error: function (xhr) {
        console.error("Error loading profile:", xhr.responseText);
        $("#navbarProfileImage").hide();
        $("#defaultProfileIcon").show();
      },
    });
  } else {
    console.error("No username found in cookie.");
  }

  // =======================================
  // CRUD: BRAND MANAGEMENT
  // =======================================

  // -------------------------------
  // Create Brand
  // -------------------------------
  const createBrandForm = $("#brandForm")[0];
  const createBrandImage = createBrandForm.querySelector('input[name="image"]');
  const createBrandPreview = document.getElementById("createBrandImagePreview");
  let createBrandPreviewUrl = null;
  let createBrandPreviewRevision = 0;
  let createBrandSubmitting = false;

  function clearCreateBrandPreview() {
    createBrandPreviewRevision++;
    createBrandPreview.onload = null;
    createBrandPreview.onerror = null;
    createBrandPreview.hidden = true;
    createBrandPreview.removeAttribute("src");
    if (createBrandPreviewUrl) {
      URL.revokeObjectURL(createBrandPreviewUrl);
      createBrandPreviewUrl = null;
    }
    createBrandImage.setCustomValidity("");
    $("#createBrandImageError").text("");
  }

  function setCreateBrandState() {
    const isAdmin = role === "admin";
    const notice = isAdmin
      ? "Brands created by administrators are approved immediately."
      : role === "seller"
        ? "New brands require administrator approval before they become available for use. Your submitted brand will have Pending status until reviewed."
        : "Please check the approval process before submitting a brand.";
    $("#createBrandApprovalNotice").text(notice);
    const label = role === "seller" ? "Submit for Review" : "Create Brand";
    $("#createBrand")
      .prop("disabled", createBrandSubmitting)
      .text(createBrandSubmitting ? "Submitting..." : label);
  }

  $("#brandModal").on("show.bs.modal", setCreateBrandState);
  $("#brandForm").on("reset", clearCreateBrandPreview);
  $(createBrandImage).on("change", function () {
    clearCreateBrandPreview();
    const file = this.files && this.files[0];
    if (!file) return;

    const revision = createBrandPreviewRevision;
    const invalidMessage = "Choose a valid JPEG, PNG, or GIF image.";
    createBrandImage.setCustomValidity("Checking image. Please wait.");
    file.slice(0, 12).arrayBuffer().then((buffer) => {
      if (revision !== createBrandPreviewRevision) return;
      const bytes = new Uint8Array(buffer);
      const jpeg = bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
      const png = bytes.length >= 8 &&
        [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((byte, index) => bytes[index] === byte);
      const gif = bytes.length >= 6 &&
        ["GIF87a", "GIF89a"].includes(String.fromCharCode(...bytes.slice(0, 6)));
      if (!jpeg && !png && !gif) {
        createBrandImage.setCustomValidity(invalidMessage);
        $("#createBrandImageError").text(invalidMessage);
        return;
      }

      createBrandPreviewUrl = URL.createObjectURL(file);
      createBrandPreview.onload = function () {
        if (revision === createBrandPreviewRevision) {
          createBrandImage.setCustomValidity("");
        }
      };
      createBrandPreview.onerror = function () {
        if (revision !== createBrandPreviewRevision) return;
        clearCreateBrandPreview();
        createBrandImage.setCustomValidity(invalidMessage);
        $("#createBrandImageError").text(invalidMessage);
      };
      createBrandPreview.src = createBrandPreviewUrl;
      createBrandPreview.hidden = false;
    }).catch(() => {
      if (revision !== createBrandPreviewRevision) return;
      createBrandImage.setCustomValidity(invalidMessage);
      $("#createBrandImageError").text(invalidMessage);
    });
  });

  $("#brandForm").on("submit", function (e) {
    e.preventDefault();
    if (createBrandSubmitting) return;
    if (!this.checkValidity()) {
      this.reportValidity();
      return;
    }

    const fd = new FormData(this);
    createBrandSubmitting = true;
    setCreateBrandState();

    $.ajax({
      url: `${ip}/api/brands`,
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
      },
      data: fd,
      processData: false,
      contentType: false,
      success: function (response) {
        createBrandForm.reset();
        const status = String(response?.brand?.status || "").toLowerCase();
        const message = status === "pending"
          ? "Your brand was submitted and is pending administrator review."
          : status === "approved"
            ? "Your brand was created and is approved."
            : "Your brand was submitted. Check its approval status in Brand Management.";
        Swal.fire({
          icon: "success",
          title: "Brand Submitted",
          text: message,
          showConfirmButton: false,
        }).then(() => {
          location.reload();
        });
      },
      error: function (xhr) {
        createBrandSubmitting = false;
        setCreateBrandState();
        const errors = xhr.responseJSON?.errors || {};
        const message = xhr.status === 422
          ? errors.name
            ? "Check the brand name; it may already be in use."
            : errors.image
              ? "Check the image and try a JPEG, PNG, or GIF within the allowed size."
              : "Check the entered details and try again."
          : xhr.status === 0
            ? "Unable to connect. Check your connection and try again."
            : "Unable to create the brand. Please try again.";
        Swal.fire({
          icon: "error",
          title: "Error Adding Brand",
          text: message,
        });
      },
    });
  });

  // -------------------------------
  // Display Approved Brands (Table)
  // -------------------------------
  $.ajax({
    url: `${ip}/api/brands`,
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/json",
    },
    success: function (res) {
      const brands = res.data ?? res;
      brandsCache = Array.isArray(brands) ? brands : [];
      brandsCache.forEach(cacheSeller);

      const approvedBrands = filterBrandsForRole(brandsCache).filter(
        (brand) =>
          normalizeBrandStatus(brand.status || brand.approval_status) ===
          "approved",
      );

      // Initialize DataTable
      if ($.fn.DataTable.isDataTable("#approved-brand-table")) {
        $("#approved-brand-table").DataTable().destroy();
      }
      $("#approved-brand-table tbody").empty();

      if (!approvedBrands || approvedBrands.length === 0) {
        $("#approved-brand-table tbody").html(
          `<tr><td colspan="9" class="text-center text-muted py-4">No Approved Brands found.</td></tr>`,
        );
      } else {
        approvedBrands.forEach((brand) => {
          const status = normalizeBrandStatus(
            brand.status || brand.approval_status,
          );
          const statusBadge = getStatusBadge(status);
          const active = isBrandActive(brand.is_active);
          const activityBadge = getBrandActivityBadge(brand.is_active);
          const seller = getBrandSellerDisplayName(brand);
          const description =
            brand.description || brand.approval_reason || "N/A";
          const approvedDate = formatBrandDate(
            brand.approved_at || brand.updated_at || brand.created_at,
          );

          let approvedActionButtons = `
            <button
              class="btn btn-sm btn-info view-brand"
              data-id="${brand.brand_id}"
              data-toggle="modal"
              data-target="#brandApprovedDetailsModal">
              <i class="fas fa-eye"></i> View
            </button>
          `;

          if (role === "seller") {
            // Request Edit is always available
            // while the brand remains approved.
            approvedActionButtons += `
    <button
      class="btn btn-sm btn-warning request-edit-btn"
      data-id="${brand.brand_id}">
      <i class="fas fa-edit"></i> Request Edit
    </button>
  `;

            // Active brand → Deactivate
            if (active) {
              approvedActionButtons += `
                <button
                  class="btn btn-sm btn-danger toggle-brand-activity"
                  data-id="${brand.brand_id}"
                  data-action="deactivate">

                  <i class="fas fa-ban"></i>
                  Deactivate
                </button>
              `;

              // Deactivated brand → Reactivate
            } else {
              approvedActionButtons += `
                <button
                  class="btn btn-sm btn-success toggle-brand-activity"
                  data-id="${brand.brand_id}"
                  data-action="reactivate">

                  <i class="fas fa-check-circle"></i>
                  Reactivate
                </button>
              `;
            }
          }

          $("#approved-brand-table tbody").append(`
            <tr>
              <td>${brand.brand_id || "N/A"}</td>
              <td>${brand.name || "N/A"}</td>
              <td>${seller}</td>
              <td>${description}</td>
              <td>${statusBadge}</td>
              <td>${activityBadge}</td>
              <td>${approvedDate}</td>
              <td>
                <img src="${getBrandImageUrl(brand.image)}" 
                     width="50" height="50">
              </td>
              <td>
                ${approvedActionButtons}
              </td>
            </tr>
          `);
        });

        $("#approved-brand-table").DataTable({
          pageLength: 10,
          lengthChange: false,
          searching: true,
          responsive: true,
          columnDefs: [
            { orderable: false, targets: -1, className: "text-center" },
          ],
        });
      }
    },
    error: function (xhr) {
      console.error("Error fetching brands:", xhr);
      Swal.fire(
        "Error",
        getAjaxErrorMessage(xhr, "Failed to load brands"),
        "error",
      );
    },
  });

  // -------------------------------
  // Display Approval Brands (Table)
  // -------------------------------
  $.ajax({
    url: `${ip}/api/brands`,
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/json",
    },
    success: function (res) {
      const brands = res.data ?? res;
      brandsCache = Array.isArray(brands) ? brands : [];
      brandsCache.forEach(cacheSeller);

      const pendingBrands = filterBrandsForRole(brandsCache).filter(
        (brand) =>
          normalizeBrandStatus(brand.status || brand.approval_status) ===
          "pending",
      );

      // Initialize DataTable
      if ($.fn.DataTable.isDataTable("#approval-brand-table")) {
        $("#approval-brand-table").DataTable().destroy();
      }
      $("#approval-brand-table tbody").empty();

      if (!pendingBrands || pendingBrands.length === 0) {
        $("#approval-brand-table tbody").html(
          `<tr><td colspan="8" class="text-center text-muted py-4">No Pending Brands found.</td></tr>`,
        );
      } else {
        pendingBrands.forEach((brand) => {
          const status = normalizeBrandStatus(
            brand.status || brand.approval_status,
          );
          const statusBadge = getStatusBadge(status);
          const seller = getBrandSellerDisplayName(brand);
          const description =
            brand.description || brand.approval_reason || "N/A";
          const submittedDate = formatBrandDate(
            brand.created_at || brand.submitted_at || brand.updated_at,
          );

          let actionButtons = `
            <button class="btn btn-sm btn-info view-brand" data-id="${brand.brand_id}" data-toggle="modal" data-target="#brandApprovalModal">
              <i class="fas fa-eye"></i> View
            </button>
          `;

          // Add Edit button for sellers
          if (role === "seller") {
            actionButtons += `
              <button class="btn btn-sm btn-primary editBtn" data-id="${brand.brand_id}">
                <i class="fas fa-edit"></i> Edit
              </button>
            `;
          }

          $("#approval-brand-table tbody").append(`
            <tr>
              <td>${brand.brand_id || "N/A"}</td>
              <td>${brand.name || "N/A"}</td>
              <td>${seller}</td>
              <td>${description}</td>
              <td>${statusBadge}</td>
              <td>${submittedDate}</td>
              <td>
                <img src="${getBrandImageUrl(brand.image)}" 
                     width="50" height="50">
              </td>
              <td>
                ${actionButtons}
              </td>
            </tr>
          `);
        });

        $("#approval-brand-table").DataTable({
          pageLength: 10,
          lengthChange: false,
          searching: true,
          responsive: true,
          columnDefs: [
            { orderable: false, targets: -1, className: "text-center" },
          ],
        });
      }
    },
    error: function (xhr) {
      console.error("Error fetching brands:", xhr);
      Swal.fire(
        "Error",
        getAjaxErrorMessage(xhr, "Failed to load brands"),
        "error",
      );
    },
  });

  // =======================================
  // Display Rejected Brands
  // =======================================
  $.ajax({
    url: `${ip}/api/brands`,
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/json",
    },

    success: function (res) {
      const brands = res.data ?? res;
      const allBrands = Array.isArray(brands) ? brands : [];

      allBrands.forEach(cacheSeller);

      const rejectedBrands = filterBrandsForRole(allBrands).filter(
        (brand) =>
          normalizeBrandStatus(brand.status || brand.approval_status) ===
          "rejected",
      );

      if ($.fn.DataTable.isDataTable("#rejected-brand-table")) {
        $("#rejected-brand-table").DataTable().destroy();
      }

      $("#rejected-brand-table tbody").empty();

      if (rejectedBrands.length === 0) {
        $("#rejected-brand-table tbody").html(`
        <tr>
          <td
            colspan="9"
            class="text-center text-muted py-4">
            No Rejected Brands found.
          </td>
        </tr>
      `);

        return;
      }

      rejectedBrands.forEach((brand) => {
        const status = normalizeBrandStatus(
          brand.status || brand.approval_status,
        );

        const seller = getBrandSellerDisplayName(brand);

        const statusBadge = getStatusBadge(status);

        const description = brand.description || "N/A";

        const rejectionReason = brand.approval_reason || "No reason provided.";

        const submittedDate = formatBrandDate(
          brand.created_at || brand.submitted_at || brand.updated_at,
        );

        let actionButtons = `
        <button
          class="btn btn-sm btn-info view-brand"
          data-id="${brand.brand_id}"
          data-toggle="modal"
          data-target="#brandApprovedDetailsModal">

          <i class="fas fa-eye"></i>
          View
        </button>
      `;

        if (role === "seller") {
          actionButtons += `
          <button
            class="btn btn-sm btn-warning resubmit-brand-btn"
            data-id="${brand.brand_id}">

            <i class="fas fa-redo"></i>
            Edit & Resubmit
          </button>
        `;
        }

        $("#rejected-brand-table tbody").append(`
        <tr>
          <td>${brand.brand_id || "N/A"}</td>

          <td>${brand.name || "N/A"}</td>

          <td>${seller}</td>

          <td>${description}</td>

          <td>${statusBadge}</td>

          <td>
            <span class="text-danger">
              ${rejectionReason}
            </span>
          </td>

          <td>${submittedDate}</td>

          <td>
            <img
              src="${getBrandImageUrl(brand.image)}"
              width="50"
              height="50">
          </td>

          <td>
            ${actionButtons}
          </td>
        </tr>
      `);
      });

      $("#rejected-brand-table").DataTable({
        pageLength: 10,
        lengthChange: false,
        searching: true,
        responsive: true,
        columnDefs: [
          {
            orderable: false,
            targets: -1,
            className: "text-center",
          },
        ],
      });
    },

    error: function (xhr) {
      console.error("Error fetching rejected brands:", xhr);
    },
  });

  // -------------------------------
  // View Brand (Approved Details Modal)
  // -------------------------------
  $(document).on("click", ".view-brand", function (e) {
    e.preventDefault();
    const brandId = $(this).data("id");
    const targetModal = $(this).data("target") || "#brandApprovedDetailsModal";
    $(targetModal).attr("data-brand-id", brandId);

    const cachedBrand = brandsCache.find(
      (brand) =>
        String(brand.brand_id || brand.id || "") === String(brandId || ""),
    );
    if (cachedBrand) {
      populateBrandApprovedDetailsModal(cachedBrand, targetModal);
    }

    $.ajax({
      url: `${ip}/api/brands/${brandId}`,
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
      },
      success: function (res) {
        const brand = res.data ?? res;
        populateBrandApprovedDetailsModal(brand, targetModal);

        if (brand) {
          const cacheIndex = brandsCache.findIndex(
            (item) =>
              String(item.brand_id || item.id || "") ===
              String(brand.brand_id || brand.id || ""),
          );

          if (cacheIndex >= 0) {
            brandsCache[cacheIndex] = brand;
          } else {
            brandsCache.push(brand);
          }
        }
      },
      error: function () {
        Swal.fire("Error", "Failed to fetch brand details", "error");
      },
    });
  });

  // -------------------------------
  // Reject Brand Prompt
  // -------------------------------
  function openRejectBrandPrompt(brandId) {
    const showRejectAlert = () => {
      Swal.fire({
        title: "Reject Brand?",
        input: "textarea",
        inputLabel: "Reason for rejection",
        inputPlaceholder: "Enter the reason why this brand is rejected...",
        inputAttributes: {
          "aria-label": "Enter reason for rejection",
        },
        showCancelButton: true,
        confirmButtonText: "Reject",
        confirmButtonColor: "#d33",
        focusConfirm: false,
        didOpen: () => {
          const input = Swal.getInput();
          if (input) input.focus();
        },
        inputValidator: (value) => {
          if (!value || !value.trim()) {
            return "Please enter a reason for rejecting this brand.";
          }
        },
      }).then((result) => {
        if (!result.isConfirmed) return;

        $.ajax({
          url: `${ip}/api/brands/${brandId}/reject`,
          method: "PUT",
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
          },
          data: {
            reason: result.value.trim(),
          },
          success: function (res) {
            Swal.fire(
              "Rejected",
              res?.msg || "Brand rejected successfully.",
              "success",
            ).then(() => location.reload());
          },
          error: function (xhr) {
            Swal.fire(
              "Error",
              getAjaxErrorMessage(xhr, "Rejection failed"),
              "error",
            );
          },
        });
      });
    };

    // If a Bootstrap modal is open, close it first
    const $openModal = $(".modal.show");

    if ($openModal.length) {
      $openModal.one("hidden.bs.modal", function () {
        showRejectAlert();
      });

      $openModal.modal("hide");
    } else {
      showRejectAlert();
    }
  }

  // -------------------------------
  // Brand Approval Modal Actions
  // -------------------------------
  $("#approveBrandBtn").on("click", function () {
    const brandId = $("#brandApprovalModal").attr("data-brand-id");

    if (!brandId) {
      Swal.fire("Error", "No brand selected.", "error");
      return;
    }

    if (role !== "admin") {
      Swal.fire("Unauthorized", "Only admins can approve brands.", "warning");
      return;
    }

    $.ajax({
      url: `${ip}/api/brands/${brandId}/approve`,
      method: "PUT",
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
      },
      success: function (res) {
        Swal.fire("Approved", res?.msg || "Brand approved.", "success").then(
          () => location.reload(),
        );
      },
      error: function (xhr) {
        Swal.fire(
          "Error",
          getAjaxErrorMessage(xhr, "Approval failed"),
          "error",
        );
      },
    });
  });

  $("#rejectBrandBtn").on("click", function () {
    const brandId = $("#brandApprovalModal").attr("data-brand-id");

    if (!brandId) {
      Swal.fire("Error", "No brand selected.", "error");
      return;
    }

    if (role !== "admin") {
      Swal.fire("Unauthorized", "Only admins can reject brands.", "warning");
      return;
    }

    openRejectBrandPrompt(brandId);
  });

  $("#rejectApprovedBrandBtn").on("click", function () {
    const brandId = $("#brandApprovedDetailsModal").attr("data-brand-id");

    if (!brandId) {
      Swal.fire("Error", "No brand selected.", "error");
      return;
    }

    if (role !== "admin") {
      Swal.fire("Unauthorized", "Only admins can reject brands.", "warning");
      return;
    }

    openRejectBrandPrompt(brandId);
  });

  // =======================================
  // Open Brand Edit Modal
  // =======================================
  let editBrandSubmitting = false;
  let editBrandOpenRequest = 0;

  function setEditBrandSubmitState(mode) {
    const labels = {
      "request-edit": '<i class="fas fa-paper-plane"></i> Submit for Review',
      resubmit: '<i class="fas fa-redo"></i> Resubmit for Review',
      edit: '<i class="fas fa-save"></i> Update',
    };

    $("#editBrand").prop("disabled", editBrandSubmitting);
    if (editBrandSubmitting) {
      $("#editBrand").text("Submitting...");
    } else {
      $("#editBrand").html(labels[mode] || labels.edit);
    }
  }

  function openBrandEditModal(brandId, mode = "edit") {
    const openRequest = ++editBrandOpenRequest;

    $.ajax({
      url: `${ip}/api/brands/${brandId}`,
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
      },

      success: function (res) {
        if (openRequest !== editBrandOpenRequest) return;
        const brand = res.data ?? res;
        const status = String(brand.status || brand.approval_status || "")
          .trim()
          .toLowerCase();
        const notices = {
          pending: "This brand is awaiting administrator approval. You can update its details while it is pending.",
          approved: "Changes to approved brands require administrator review. Submitting changes will return this brand to Pending status.",
          rejected: "This brand was rejected. Update its details and resubmit it for administrator review.",
        };

        $("#brand_id").val(brandId);
        $("#editName").val(brand.name || "");
        $("#editDescription").val(brand.description || "");
        $("#editBrandForm").find('input[name="image"]').val("");
        $("#editBrandApprovalNotice").text(
          Object.prototype.hasOwnProperty.call(notices, status)
            ? notices[status]
            : "Approval status is unavailable. Please check the brand's status before submitting changes.",
        );

        if (brand.image) {
          $("#currentImagePreview")
            .attr("src", getBrandImageUrl(brand.image))
            .show();
        } else {
          $("#currentImagePreview").hide();
        }

        // Remember why the edit modal was opened.
        $("#editBrandForm").data("edit-mode", mode);

        if (mode === "request-edit") {
          $("#editBrandModal .modal-title").text("Request Brand Update");
        } else if (mode === "resubmit") {
          $("#editBrandModal .modal-title").text("Edit and Resubmit Brand");
        } else {
          $("#editBrandModal .modal-title").text("Edit Pending Brand");
        }
        setEditBrandSubmitState(mode);

        $("#editBrandModal").modal("show");
      },

      error: function (xhr) {
        if (openRequest !== editBrandOpenRequest) return;
        Swal.fire(
          "Error",
          getAjaxErrorMessage(xhr, "Failed to fetch brand details"),
          "error",
        );
      },
    });
  }

  // =======================================
  // Edit Pending Brand
  // =======================================
  $(document).on("click", ".editBtn", function (e) {
    e.preventDefault();

    const brandId = $(this).data("id");

    openBrandEditModal(brandId, "edit");
  });

  // =======================================
  // Request Edit for Approved Brand
  // =======================================
  $(document).on("click", ".request-edit-btn", function (e) {
    e.preventDefault();

    const brandId = $(this).data("id");

    Swal.fire({
      title: "Request Brand Edit?",
      html: `
      <p>
        Changes to an approved brand must be reviewed again
        by an administrator.
      </p>

      <p class="mb-0">
        <strong>After you submit the changes, the brand will
        return to Pending status until it is approved again.</strong>
      </p>
    `,
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Continue Editing",
      cancelButtonText: "Cancel",
    }).then((result) => {
      if (!result.isConfirmed) {
        return;
      }

      openBrandEditModal(brandId, "request-edit");
    });
  });

  // =======================================
  // Edit and Resubmit Rejected Brand
  // =======================================
  $(document).on("click", ".resubmit-brand-btn", function (e) {
    e.preventDefault();

    const brandId = $(this).data("id");

    Swal.fire({
      title: "Resubmit Brand?",
      html: `
        <p>
          You can correct the information that caused
          the brand to be rejected.
        </p>

        <p class="mb-0">
          After submitting your changes, the brand will
          return to <strong>Pending</strong> status for
          administrator review.
        </p>
      `,
      icon: "info",
      showCancelButton: true,
      confirmButtonText: "Edit Brand",
      cancelButtonText: "Cancel",
    }).then((result) => {
      if (!result.isConfirmed) {
        return;
      }

      openBrandEditModal(brandId, "resubmit");
    });
  });

  // -------------------------------
  // Update Brand
  // -------------------------------
  $("#editBrandForm").on("submit", function (e) {
    e.preventDefault();
    if (editBrandSubmitting) return;

    const fd = new FormData(this);
    const mode = $(this).data("edit-mode") || "edit";

    editBrandSubmitting = true;
    setEditBrandSubmitState(mode);

    $.ajax({
      url: `${ip}/api/brands/${$("#brand_id").val()}`,
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
      },
      data: fd,
      processData: false,
      contentType: false,

      success: function (res) {
        $("#editBrandModal").modal("hide");

        let title = "Brand Updated";

        if (mode === "request-edit") {
          title = "Edit Request Submitted";
        }

        if (mode === "resubmit") {
          title = "Brand Resubmitted";
        }

        Swal.fire({
          icon: "success",
          title: title,
          text: res?.msg || "Brand submitted successfully.",
        }).then(() => {
          location.reload();
        });
      },

      error: function (xhr) {
        editBrandSubmitting = false;
        setEditBrandSubmitState($("#editBrandForm").data("edit-mode") || "edit");

        Swal.fire(
          "Error",
          getAjaxErrorMessage(xhr, "Unable to update brand."),
          "error",
        );
      },
    });
  });

  // -------------------------------
  // Delete Brand
  // -------------------------------
  $(document).on("click", ".deleteBtn", function (e) {
    e.preventDefault();
    const brand_id = $(this).data("id");

    Swal.fire({
      title: "Permanently Delete Brand?",
      text: "This permanently deletes the brand and cannot be undone. Brands referenced by products or edit history cannot be deleted.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Delete Permanently",
    }).then((result) => {
      if (result.isConfirmed) {
        $.ajax({
          url: `${ip}/api/brands/${brand_id}`,
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
          },
          success: function (res) {
            Swal.fire("Deleted!", res.msg, "success").then(() => {
              location.reload();
            });
          },
          error: function (xhr) {
            Swal.fire("Error", getAjaxErrorMessage(xhr, "Unable to delete brand."), "error");
          },
        });
      }
    });
  });

  // -------------------------------
  // Fetch Cart Count
  // -------------------------------
  function updateCartCount(count) {
    $("#cart-count").text(count);
  }

  // Fetch cart count on page load for regular users.
  if ((role === "user" || role === "seller") && token) {
    $.ajax({
      url: `${ip}/api/cart`,
      method: "GET",
      headers: {
        Authorization: "Bearer " + token,
        Accept: "application/json",
      },
      success: function (response) {
        console.log("Cart items fetched successfully:", response);
        updateCartCount(response.count);
      },
    });
  }

  // =======================================
  // Deactivate / Reactivate Brand
  // =======================================
  $(document).on("click", ".toggle-brand-activity", function (e) {
    e.preventDefault();

    const brandId = $(this).data("id");
    const action = $(this).data("action");

    const isDeactivating = action === "deactivate";

    Swal.fire({
      title: isDeactivating ? "Deactivate Brand?" : "Reactivate Brand?",

      text: isDeactivating
        ? "This shared brand may be used by other sellers. Their products may become unavailable, but existing products, carts and order records will not be deleted."
        : "This approved brand will become available to customers again.",

      icon: isDeactivating ? "warning" : "question",

      showCancelButton: true,

      confirmButtonText: isDeactivating ? "Yes, Deactivate" : "Yes, Reactivate",

      cancelButtonText: "Cancel",
    }).then((result) => {
      if (!result.isConfirmed) {
        return;
      }

      $.ajax({
        url: `${ip}/api/brands/${brandId}/${action}`,
        method: "PUT",

        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
        },

        success: function (res) {
          Swal.fire({
            icon: "success",

            title: isDeactivating ? "Brand Deactivated" : "Brand Reactivated",

            text: res?.msg || "Brand availability updated successfully.",
          }).then(() => {
            location.reload();
          });
        },

        error: function (xhr) {
          Swal.fire(
            "Error",
            getAjaxErrorMessage(xhr, "Unable to update brand availability."),
            "error",
          );
        },
      });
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

  $(document).on("input keyup search change", "#brandSearchInput", function () {
    brandSearchTerm = String($(this).val() || "")
      .toLowerCase()
      .trim();
    renderBrandsTable();
  });
});
