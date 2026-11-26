// frontend/js/dashboard.js
const API = "http://localhost:5000/api";
const token = localStorage.getItem("token");

const IDENTITY_META = {
  AADHAAR:    { label: "Aadhaar",         icon: "fa-id-card",                color: "#4f8ef7", bg: "rgba(79,142,247,0.12)",  issuer: "UIDAI [Sandbox]"         },
  PAN:        { label: "PAN Card",        icon: "fa-receipt",                color: "#f59e0b", bg: "rgba(245,158,11,0.12)", issuer: "Income Tax [Sandbox]"    },
  ABHA:       { label: "ABHA",            icon: "fa-heart-pulse",            color: "#22c55e", bg: "rgba(34,197,94,0.12)",  issuer: "ABDM [Sandbox]"          },
  PHONE:      { label: "Phone",           icon: "fa-mobile-screen-button",   color: "#06d6a0", bg: "rgba(6,214,160,0.12)",  issuer: "Telecom [Sandbox]"       },
  DL:         { label: "Driving Licence", icon: "fa-car",                    color: "#8b5cf6", bg: "rgba(139,92,246,0.12)", issuer: "Transport [Sandbox]"     },
  DIGILOCKER: { label: "DigiLocker",      icon: "fa-box-archive",            color: "#ef4444", bg: "rgba(239,68,68,0.12)",  issuer: "MeitY [Sandbox]"         }
};

/* =========== TAB SWITCHING =========== */
let activeTab = "overview";
function showTab(tab) {
  activeTab = tab;
  ["overview", "identities", "consent"].forEach(t => {
    document.getElementById(`tab${t.charAt(0).toUpperCase()}${t.slice(1)}`).style.display = t === tab ? "" : "none";
    const btn = document.getElementById(`tabBtn${t.charAt(0).toUpperCase()}${t.slice(1)}`);
    if (btn) btn.classList.toggle("active", t === tab);
  });
  if (tab === "consent") loadConsentPreview();
}

/* =========== LOGOUT =========== */
function logout() {
  localStorage.clear();
  window.location.href = "login.html";
}

/* =========== LOAD PROFILE =========== */
async function loadDashboard() {
  if (!token) { window.location.href = "login.html"; return; }

  try {
    const res = await fetch(`${API}/dashboard/profile`, {
      headers: { Authorization: `Bearer ${token}` }
    });

    if (res.status === 401) { window.location.href = "login.html"; return; }

    const data = await res.json();
    if (!data.success) { showError("Could not load profile."); return; }

    document.getElementById("loadingState").style.display = "none";
    document.getElementById("tabOverview").style.display = "";

    const p = data.profile;

    // Navbar
    const navName = document.getElementById("navName");
    const navUID  = document.getElementById("navUID");
    if (navName) navName.textContent = p.fullName || p.email.split("@")[0];
    if (navUID)  navUID.textContent  = p.unifiedId;

    // Welcome
    const welcomeName = document.getElementById("welcomeName");
    if (welcomeName) welcomeName.textContent = `Welcome, ${p.fullName || p.email.split("@")[0]}`;

    // UID badge
    document.getElementById("uidValue").textContent = p.unifiedId;

    // Stats
    document.getElementById("statLinked").textContent = p.linkedCount;
    document.getElementById("statScore").textContent  = p.trustScore + "%";
    document.getElementById("statPending").textContent = p.pendingConsentCount;

    // Consent badge
    if (p.pendingConsentCount > 0) {
      const badge = document.getElementById("consentBadge");
      if (badge) {
        badge.textContent = p.pendingConsentCount;
        badge.style.display = "inline";
      }
      const quickText = document.getElementById("quickConsentText");
      if (quickText) quickText.textContent = `${p.pendingConsentCount} pending request${p.pendingConsentCount > 1 ? "s" : ""}`;
    }

    // Store in localStorage for account page
    localStorage.setItem("fullName",  p.fullName || "");
    localStorage.setItem("unifiedId", p.unifiedId);

    // Render identity cards
    renderIdentityCards(p.identityCards, "identityCardsGrid");
    renderIdentityCardsDetail(p.identityCards, "identityCardsDetail");

  } catch (err) {
    console.error("DASHBOARD ERROR:", err);
    showError("Cannot connect to server.");
  }
}

/* =========== RENDER OVERVIEW CARDS =========== */
function renderIdentityCards(cards, containerId) {
  const container = document.getElementById(containerId);
  if (!container) return;
  container.innerHTML = "";

  cards.forEach(card => {
    const meta = IDENTITY_META[card.type] || { label: card.type, icon: "fa-id-badge", color: "#999", bg: "rgba(128,128,128,0.1)", issuer: "" };

    let statusBadge = "";
    let cardClass   = "";

    if (card.status === "VERIFIED") {
      statusBadge = `<span class="badge-verified">✓ Verified</span>`;
      cardClass = "verified";
    } else if (card.status === "REVOKED") {
      statusBadge = `<span class="badge-revoked">✗ Revoked</span>`;
      cardClass = "revoked";
    } else {
      statusBadge = `<span class="badge-not-linked">Not Linked</span>`;
    }

    let assuranceBadge = "";
    if (card.assuranceLevel === "HIGH")   assuranceBadge = `<span class="badge-high">High Assurance</span>`;
    if (card.assuranceLevel === "MEDIUM") assuranceBadge = `<span class="badge-medium">Medium Assurance</span>`;

    const linkBtn = card.status !== "VERIFIED"
      ? `<a href="link.html" style="font-size:12px; color:var(--accent-blue); font-weight:600; text-decoration:none; margin-top:6px; display:block;">
           <i class="fa-solid fa-plus me-1"></i>Link now
         </a>`
      : "";

    container.innerHTML += `
      <div class="col-6 col-md-4 col-lg-2">
        <div class="identity-card ${cardClass}" style="height:100%;">
          <div class="identity-icon" style="background:${meta.bg};">
            <i class="fa-solid ${meta.icon}" style="color:${meta.color};"></i>
          </div>
          <div style="font-weight:700; font-size:13px; margin-bottom:6px;">${meta.label}</div>
          ${statusBadge}
          ${assuranceBadge ? `<div class="mt-2">${assuranceBadge}</div>` : ""}
          ${linkBtn}
        </div>
      </div>
    `;
  });
}

/* =========== RENDER DETAIL CARDS =========== */
function renderIdentityCardsDetail(cards, containerId) {
  const container = document.getElementById(containerId);
  if (!container) return;
  container.innerHTML = "";

  cards.forEach(card => {
    const meta = IDENTITY_META[card.type] || { label: card.type, icon: "fa-id-badge", color: "#999", bg: "rgba(128,128,128,0.1)" };

    let statusBadge = "";
    if (card.status === "VERIFIED")    statusBadge = `<span class="badge-verified">✓ Verified</span>`;
    else if (card.status === "REVOKED") statusBadge = `<span class="badge-revoked">Revoked</span>`;
    else statusBadge = `<span class="badge-not-linked">Not Linked</span>`;

    let assuranceBadge = "";
    if (card.assuranceLevel === "HIGH")   assuranceBadge = `<span class="badge-high">High</span>`;
    if (card.assuranceLevel === "MEDIUM") assuranceBadge = `<span class="badge-medium">Medium</span>`;

    const linkedDate = card.linkedDate
      ? new Date(card.linkedDate).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })
      : "—";

    const actionBtn = card.status === "VERIFIED"
      ? `<a href="unlink.html" class="btn btn-danger-outline btn-sm mt-2">
           <i class="fa-solid fa-unlink me-1"></i>Revoke
         </a>`
      : `<a href="link.html" class="btn btn-outline-primary btn-sm mt-2" style="font-size:12px;">
           <i class="fa-solid fa-link me-1"></i>Link Now
         </a>`;

    container.innerHTML += `
      <div class="col-md-6 col-lg-4">
        <div class="identity-card ${card.status === "VERIFIED" ? "verified" : card.status === "REVOKED" ? "revoked" : ""}">
          <div class="d-flex align-items-center gap-3 mb-3">
            <div class="identity-icon" style="background:${meta.bg}; margin-bottom:0;">
              <i class="fa-solid ${meta.icon}" style="color:${meta.color};"></i>
            </div>
            <div>
              <div style="font-weight:700; font-size:15px;">${meta.label}</div>
              <div style="font-size:11px; color:var(--text-muted);">${meta.issuer || ""}</div>
            </div>
          </div>
          <div class="d-flex align-items-center gap-2 flex-wrap mb-2">
            ${statusBadge}
            ${assuranceBadge}
          </div>
          ${card.linkedDate ? `<div style="font-size:12px; color:var(--text-muted);">Linked: ${linkedDate}</div>` : ""}
          ${card.verifiedBy ? `<div style="font-size:12px; color:var(--text-muted);">Via: ${card.verifiedBy}</div>` : ""}
          ${actionBtn}
        </div>
      </div>
    `;
  });
}

/* =========== CONSENT PREVIEW =========== */
async function loadConsentPreview() {
  const container = document.getElementById("consentPreview");
  if (!container) return;

  try {
    const res = await fetch(`${API}/consent/pending`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const data = await res.json();

    if (!data.requests || data.requests.length === 0) {
      container.innerHTML = `
        <div class="empty-state text-center py-4" style="color:var(--text-muted);">
          <i class="fa-solid fa-handshake" style="font-size:2.5rem; margin-bottom:12px; opacity:0.4;"></i>
          <div>No pending consent requests.</div>
          <div style="font-size:13px; margin-top:4px;">When an organization requests your data, it will appear here.</div>
        </div>
      `;
      return;
    }

    container.innerHTML = data.requests.slice(0, 3).map(req => {
      const orgClass = `org-${(req.orgType || "other").toLowerCase()}`;
      return `
        <div class="consent-card mb-3">
          <div class="d-flex align-items-start justify-content-between flex-wrap gap-2 mb-3">
            <div>
              <div class="consent-org-badge ${orgClass} mb-2">
                <i class="fa-solid fa-building"></i>${req.organizationName}
              </div>
              <div style="font-size:13px; color:var(--text-muted);">
                Requests: ${req.requestedFields.join(", ")}
              </div>
            </div>
            <span class="badge-pending">Pending</span>
          </div>
          <a href="consent.html" class="btn btn-primary btn-sm">
            <i class="fa-solid fa-eye me-1"></i>Review & Respond
          </a>
        </div>
      `;
    }).join("") + (data.requests.length > 3 ? `<a href="consent.html" style="color:var(--accent-blue); font-size:13px;">View all ${data.requests.length} requests →</a>` : "");

  } catch (err) {
    container.innerHTML = `<p style="color:var(--text-muted);">Could not load consent requests.</p>`;
  }
}

/* =========== ERROR STATE =========== */
function showError(msg) {
  document.getElementById("loadingState").style.display = "none";
  const errState = document.getElementById("errorState");
  const errMsg   = document.getElementById("errorMsg");
  if (errState) errState.style.display = "";
  if (errMsg)   errMsg.textContent = msg;
}

// Initialize
loadDashboard();
