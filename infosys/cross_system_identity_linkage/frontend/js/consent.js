// frontend/js/consent.js
const API = "http://localhost:5000/api";
const token = localStorage.getItem("token");

const FIELD_ICONS = {
  AADHAAR:   { icon: "fa-id-card",              color: "#4f8ef7", label: "Aadhaar Verification"   },
  PAN:       { icon: "fa-receipt",              color: "#f59e0b", label: "PAN Verification"        },
  ABHA:      { icon: "fa-heart-pulse",          color: "#22c55e", label: "ABHA Verification"       },
  PHONE:     { icon: "fa-mobile-screen-button", color: "#06d6a0", label: "Phone Verification"      },
  DL:        { icon: "fa-car",                  color: "#8b5cf6", label: "Driving Licence"         },
  DIGILOCKER:{ icon: "fa-box-archive",          color: "#ef4444", label: "DigiLocker"              },
  NAME:      { icon: "fa-user",                 color: "#94a3b8", label: "Full Name"               },
  EMAIL:     { icon: "fa-envelope",             color: "#94a3b8", label: "Email Address"           },
  ADDRESS:   { icon: "fa-map-marker-alt",       color: "#94a3b8", label: "Address Verification"   }
};

const ORG_ICONS = {
  BANK:      { icon: "🏦", cls: "org-bank" },
  HOSPITAL:  { icon: "🏥", cls: "org-hospital" },
  INSURANCE: { icon: "🛡️", cls: "org-insurance" },
  GOVT:      { icon: "🏛️", cls: "org-govt" },
  OTHER:     { icon: "🏢", cls: "org-other" }
};

let consentTab = "pending";
let pendingRequests = [];
let historyRequests = [];

function switchConsentTab(tab) {
  consentTab = tab;
  document.getElementById("tabBtnPending").className  = tab === "pending"  ? "btn btn-primary btn-sm" : "btn btn-ghost btn-sm";
  document.getElementById("tabBtnHistory").className  = tab === "history"  ? "btn btn-primary btn-sm" : "btn btn-ghost btn-sm";
  document.getElementById("pendingList").style.display = tab === "pending"  ? "" : "none";
  document.getElementById("historyList").style.display = tab === "history"  ? "" : "none";
}

/* =========== LOAD ALL =========== */
async function loadConsent() {
  if (!token) { window.location.href = "login.html"; return; }

  try {
    // Fetch pending
    const [pendRes, histRes] = await Promise.all([
      fetch(`${API}/consent/pending`,  { headers: { Authorization: `Bearer ${token}` } }),
      fetch(`${API}/consent/history`,  { headers: { Authorization: `Bearer ${token}` } })
    ]);

    const pendData = await pendRes.json();
    const histData = await histRes.json();

    pendingRequests = pendData.requests || [];
    historyRequests = histData.requests || [];

    document.getElementById("consentLoading").style.display = "none";
    document.getElementById("pendingList").style.display = "";

    // Update badge
    const badge = document.getElementById("pendingCountBadge");
    if (badge) badge.textContent = pendingRequests.length;

    renderPending();
    renderHistory();

  } catch (err) {
    document.getElementById("consentLoading").innerHTML = `
      <div style="color:var(--accent-red);">Could not load consent requests. Is the server running?</div>
    `;
  }
}

/* =========== RENDER PENDING =========== */
function renderPending() {
  const container = document.getElementById("pendingList");

  if (pendingRequests.length === 0) {
    container.innerHTML = `
      <div class="text-center py-5" style="color:var(--text-muted);">
        <i class="fa-solid fa-check-circle" style="font-size:3rem; margin-bottom:16px; opacity:0.4; display:block;"></i>
        <div style="font-size:1.1rem; font-weight:600; margin-bottom:8px;">All Clear!</div>
        <div style="font-size:14px;">No pending consent requests. You're good.</div>
        <div style="font-size:13px; margin-top:8px;">When an organization submits a request with your Unified ID, it will appear here.</div>
      </div>
    `;
    return;
  }

  container.innerHTML = pendingRequests.map(req => buildConsentCard(req, true)).join("");
}

/* =========== RENDER HISTORY =========== */
function renderHistory() {
  const container = document.getElementById("historyList");

  const resolved = historyRequests.filter(r => r.status !== "PENDING");

  if (resolved.length === 0) {
    container.innerHTML = `
      <div style="color:var(--text-muted); text-align:center; padding:40px;">
        No resolved consent requests yet.
      </div>
    `;
    return;
  }

  container.innerHTML = resolved.map(req => buildConsentCard(req, false)).join("");
}

/* =========== BUILD CONSENT CARD =========== */
function buildConsentCard(req, isPending) {
  const orgInfo = ORG_ICONS[req.orgType] || ORG_ICONS.OTHER;
  const timeStr = new Date(req.requestedAt).toLocaleString("en-IN");

  const fieldsHtml = (req.requestedFields || []).map(field => {
    const fi = FIELD_ICONS[field] || { icon: "fa-question", color: "#999", label: field };
    return `
      <div class="consent-field-item">
        <div class="consent-field-icon" style="background:rgba(255,255,255,0.06);">
          <i class="fa-solid ${fi.icon}" style="color:${fi.color};"></i>
        </div>
        <div style="font-weight:600; font-size:13px;">${fi.label}</div>
      </div>
    `;
  }).join("");

  let statusSection = "";
  if (!isPending) {
    const statusMap = {
      APPROVED: `<span class="badge-verified">✓ Approved</span>`,
      DENIED:   `<span class="badge-revoked">✗ Denied</span>`,
      PENDING:  `<span class="badge-pending">Pending</span>`
    };
    statusSection = `<div class="mt-3">${statusMap[req.status] || ""}</div>`;
    if (req.resolvedAt) {
      statusSection += `<div style="font-size:12px; color:var(--text-muted); margin-top:4px;">Resolved: ${new Date(req.resolvedAt).toLocaleString("en-IN")}</div>`;
    }
  }

  const actionButtons = isPending ? `
    <div class="consent-actions">
      <button class="btn btn-allow" onclick="resolveConsent('${req._id}', 'APPROVED')">
        <i class="fa-solid fa-check me-2"></i>Allow
      </button>
      <button class="btn btn-deny" onclick="resolveConsent('${req._id}', 'DENIED')">
        <i class="fa-solid fa-times me-2"></i>Deny
      </button>
    </div>
  ` : "";

  const purpose = req.orgPurpose ? `
    <div style="font-size:13px; color:var(--text-secondary); margin-top:8px; font-style:italic;">
      Purpose: "${req.orgPurpose}"
    </div>
  ` : "";

  return `
    <div class="consent-big-card ${!isPending ? "resolved" : ""}" id="card-${req._id}">
      <div class="consent-header">
        <div>
          <div class="consent-org-badge ${orgInfo.cls} mb-2">
            ${orgInfo.icon} ${req.organizationName}
          </div>
          <div style="font-size:13px; color:var(--text-muted);">
            <i class="fa-solid fa-fingerprint me-1"></i>Requesting access to your UID: <strong>${req.unifiedId}</strong>
          </div>
          ${purpose}
        </div>
        <div style="text-align:right;">
          <div style="font-size:12px; color:var(--text-muted);">${timeStr}</div>
          ${!isPending ? statusSection : `<span class="badge-pending">Awaiting Your Response</span>`}
        </div>
      </div>

      <div class="consent-body">
        <div class="section-label mb-2">Data Requested (only these fields will be shared)</div>
        ${fieldsHtml}
        ${isPending ? `
          <div class="alert-glass mt-3" style="font-size:12px;">
            <i class="fa-solid fa-shield-halved me-1" style="color:var(--accent-blue);"></i>
            Clicking <strong>Allow</strong> will share ONLY the checked fields above. All other identity data remains private.
            You can deny this request and no data will be shared.
          </div>
        ` : ""}
      </div>

      ${actionButtons}
    </div>
  `;
}

/* =========== RESOLVE =========== */
async function resolveConsent(requestId, decision) {
  const card = document.getElementById(`card-${requestId}`);
  const btns = card.querySelectorAll("button");
  btns.forEach(b => b.disabled = true);

  try {
    const res = await fetch(`${API}/consent/resolve/${requestId}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ decision })
    });
    const data = await res.json();

    if (data.success) {
      // Update UI
      const actionsEl = card.querySelector(".consent-actions");
      if (actionsEl) {
        actionsEl.innerHTML = decision === "APPROVED"
          ? `<div style="padding:14px 24px; color:var(--accent-green); font-weight:700;"><i class="fa-solid fa-check-circle me-2"></i>Access Allowed — Verification result sent to organization.</div>`
          : `<div style="padding:14px 24px; color:var(--accent-red); font-weight:700;"><i class="fa-solid fa-times-circle me-2"></i>Access Denied — No data shared.</div>`;
      }
      card.classList.add("resolved");
      card.style.opacity = "0.7";

      // Refresh count badge
      pendingRequests = pendingRequests.filter(r => r._id !== requestId);
      const badge = document.getElementById("pendingCountBadge");
      if (badge) badge.textContent = pendingRequests.length;
    } else {
      alert(data.message || "Could not resolve request.");
      btns.forEach(b => b.disabled = false);
    }

  } catch (err) {
    alert("Server error. Please try again.");
    btns.forEach(b => b.disabled = false);
  }
}

// Initialize
loadConsent();
