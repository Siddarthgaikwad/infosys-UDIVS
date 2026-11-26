// frontend/js/org-portal.js
const API = "http://localhost:5000/api";

let selectedFields = new Set();
let lastRequestId = null;

/* ===== FIELD TOGGLE ===== */
function toggleField(field, el) {
  if (selectedFields.has(field)) {
    selectedFields.delete(field);
    el.classList.remove("selected");
  } else {
    selectedFields.add(field);
    el.classList.add("selected");
  }
}

/* ===== TAB SWITCH ===== */
function switchOrgTab(tab) {
  document.getElementById("orgTabRequest").style.display = tab === "request" ? "" : "none";
  document.getElementById("orgTabResult").style.display  = tab === "result"  ? "" : "none";
  document.getElementById("tabBtn1").className = tab === "request" ? "org-tab-btn active" : "org-tab-btn";
  document.getElementById("tabBtn2").className = tab === "result"  ? "org-tab-btn active" : "org-tab-btn";

  // Pre-fill request ID if available
  if (tab === "result" && lastRequestId) {
    const el = document.getElementById("pollRequestId");
    if (el) el.value = lastRequestId;
  }
}

/* ===== SUBMIT CONSENT REQUEST ===== */
async function submitConsentRequest() {
  const orgName    = document.getElementById("orgName")?.value.trim();
  const orgType    = document.getElementById("orgType")?.value;
  const orgPurpose = document.getElementById("orgPurpose")?.value.trim();
  const uid        = document.getElementById("orgUid")?.value.trim().toUpperCase();

  if (!orgName)  { alert("Please enter organization name."); return; }
  if (!uid)      { alert("Please enter the user's Unified ID."); return; }
  if (selectedFields.size === 0) { alert("Please select at least one field to request."); return; }

  const btn = document.getElementById("submitReqBtn");
  if (btn) { btn.disabled = true; btn.innerHTML = `<span class="spinner-sm me-2"></span>Submitting...`; }

  try {
    const res = await fetch(`${API}/consent/request`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        organizationName: orgName,
        orgType,
        orgPurpose,
        unifiedId: uid,
        requestedFields: Array.from(selectedFields)
      })
    });

    const data = await res.json();

    if (!res.ok || !data.success) {
      alert(data.message || "Request failed. Check the Unified ID.");
      return;
    }

    lastRequestId = data.requestId;

    const box = document.getElementById("requestIdBox");
    const idEl = document.getElementById("generatedRequestId");
    if (box) box.style.display = "";
    if (idEl) idEl.textContent = data.requestId;

  } catch (err) {
    alert("Server error. Is the backend running?");
  } finally {
    if (btn) { btn.disabled = false; btn.innerHTML = `<i class="fa-solid fa-paper-plane me-2"></i>Submit Consent Request`; }
  }
}

/* ===== COPY REQUEST ID ===== */
function copyRequestId() {
  if (!lastRequestId) return;
  navigator.clipboard.writeText(lastRequestId).then(() => {
    alert("Request ID copied to clipboard!");
  });
}

/* ===== POLL RESULT ===== */
async function pollResult() {
  const requestId = document.getElementById("pollRequestId")?.value.trim();
  if (!requestId) { alert("Please enter a Request ID."); return; }

  const btn = document.querySelector("#orgTabResult .btn-primary");
  if (btn) { btn.disabled = true; btn.innerHTML = `<span class="spinner-sm me-2"></span>Checking...`; }

  try {
    const res = await fetch(`${API}/consent/result/${requestId}`);
    const data = await res.json();

    if (!res.ok) {
      renderResult({ status: "ERROR", message: data.message || "Request not found." });
      return;
    }

    renderResult(data);

  } catch (err) {
    renderResult({ status: "ERROR", message: "Server error. Is the backend running?" });
  } finally {
    if (btn) { btn.disabled = false; btn.innerHTML = `<i class="fa-solid fa-magnifying-glass me-2"></i>Check Status`; }
  }
}

/* ===== RENDER RESULT ===== */
function renderResult(data) {
  const box = document.getElementById("resultBox");
  box.style.display = "";

  if (data.status === "PENDING") {
    box.className = "result-card warning mt-4";
    box.innerHTML = `
      <div style="font-weight:700; font-size:1.1rem; margin-bottom:8px; color:var(--accent-amber);">
        <i class="fa-solid fa-clock me-2"></i>Awaiting User Consent
      </div>
      <div style="color:var(--text-secondary); font-size:14px;">
        The user has not yet responded to this request. Please check back later.
      </div>
      <div style="font-size:13px; color:var(--text-muted); margin-top:8px;">Organization: <strong>${data.organizationName || "—"}</strong></div>
    `;
    return;
  }

  if (data.status === "DENIED") {
    box.className = "result-card danger mt-4";
    box.innerHTML = `
      <div style="font-weight:700; font-size:1.1rem; margin-bottom:8px; color:var(--accent-red);">
        <i class="fa-solid fa-times-circle me-2"></i>Access Denied
      </div>
      <div style="color:var(--text-secondary); font-size:14px;">
        The user has denied this consent request. No identity data is available.
      </div>
    `;
    return;
  }

  if (data.status === "APPROVED" && data.result) {
    const r = data.result;
    const isSuccess = r.overallStatus === "SUCCESS";
    const isPartial = r.overallStatus === "PARTIAL";

    const itemsHtml = (r.items || []).map(item => {
      const ok = item.status === "VERIFIED" || item.status === "VERIFIED_VIA_AADHAAR";
      return `
        <div style="display:flex; align-items:center; gap:10px; padding:10px 0; border-bottom:1px solid var(--glass-border);">
          <span style="color:${ok ? "var(--accent-green)" : "var(--accent-red)"}; font-size:18px;">${ok ? "✓" : "✗"}</span>
          <div style="flex:1;">
            <div style="font-weight:700; font-size:14px;">${item.field}</div>
            <div style="font-size:12px; color:var(--text-muted);">${item.status}${item.verifiedBy ? " · " + item.verifiedBy : ""}${item.note ? " · " + item.note : ""}</div>
            ${item.value ? `<div style="font-size:12px; color:var(--text-secondary); margin-top:2px;">Value: ${item.value}</div>` : ""}
          </div>
          ${item.assuranceLevel ? `<span class="badge-${item.assuranceLevel === "HIGH" ? "high" : "medium"}">${item.assuranceLevel}</span>` : ""}
        </div>
      `;
    }).join("");

    box.className = `result-card ${isSuccess ? "success" : isPartial ? "warning" : "danger"} mt-4`;
    box.innerHTML = `
      <div style="font-weight:800; font-size:1.1rem; margin-bottom:4px;">
        <i class="fa-solid fa-${isSuccess ? "check-circle" : "exclamation-circle"} me-2"></i>
        Verification Result: <span style="color:var(--accent-${isSuccess ? "green" : isPartial ? "amber" : "red"});">${r.overallStatus}</span>
      </div>
      <div style="font-size:13px; color:var(--text-muted); margin-bottom:16px;">
        Unified ID: <strong>${r.unifiedId}</strong> · Date: ${new Date(r.verificationDate).toLocaleString("en-IN")}
      </div>

      <div class="section-label mb-2">Verified Fields</div>
      ${itemsHtml}

      <div class="alert-glass mt-4" style="font-size:12px;">
        <i class="fa-solid fa-flask me-1"></i>
        <strong>Sandbox Result</strong> — This verification used demo sandbox issuers. No real government database was queried.
      </div>
    `;
    return;
  }

  if (data.status === "ERROR") {
    box.className = "result-card danger mt-4";
    box.innerHTML = `<i class="fa-solid fa-exclamation-triangle me-2"></i>${data.message}`;
    return;
  }

  box.className = "result-card mt-4";
  box.innerHTML = `<pre style="font-size:12px; color:var(--text-secondary);">${JSON.stringify(data, null, 2)}</pre>`;
}
