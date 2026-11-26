// frontend/js/link.js
const API = "http://localhost:5000/api";
const token = localStorage.getItem("token");

let selectedType = null;
let selectedCard = null;
let currentIdentityData = {};

const ISSUER_CONFIGS = {
  AADHAAR: {
    label: "Aadhaar", issuer: "UIDAI [Sandbox]",
    placeholder: "12-digit Aadhaar number",
    maxlength: 12,
    requiresOtp: true, requiresBiometric: true
  },
  PAN: {
    label: "PAN Card", issuer: "Income Tax Dept [Sandbox]",
    placeholder: "e.g. ABCDE1234F",
    maxlength: 10,
    requiresOtp: true, requiresBiometric: false
  },
  ABHA: {
    label: "ABHA", issuer: "ABDM [Sandbox]",
    placeholder: "e.g. 1234-5678-9012-34",
    requiresOtp: true, requiresBiometric: false
  },
  PHONE: {
    label: "Phone", issuer: "Telecom Provider [Sandbox]",
    placeholder: "10-digit mobile number",
    maxlength: 10,
    requiresOtp: true, requiresBiometric: false
  },
  DL: {
    label: "Driving Licence", issuer: "Transport Dept [Sandbox]",
    placeholder: "e.g. MH02AB123456",
    requiresOtp: true, requiresBiometric: false
  },
  DIGILOCKER: {
    label: "DigiLocker", issuer: "MeitY DigiLocker [Sandbox]",
    placeholder: "DigiLocker username or ID",
    requiresOtp: true, requiresBiometric: false
  }
};

function selectIdentity(type, cardEl) {
  // Deselect old
  if (selectedCard) selectedCard.classList.remove("selected");
  selectedCard = cardEl;
  selectedType = type;
  currentIdentityData = { type };
  cardEl.classList.add("selected");

  // Show form
  document.getElementById("issuerFormContainer").style.display = "";
  renderIssuerForm(type);

  // Hide previous results
  const resultBox = document.getElementById("linkResultBox");
  if (resultBox) resultBox.style.display = "none";
}

function renderIssuerForm(type) {
  const config = ISSUER_CONFIGS[type];
  const container = document.getElementById("issuerForms");
  if (!container) return;

  const biometricSection = config.requiresBiometric ? `
    <div>
      <label class="form-label">Biometric Verification</label>
      <select class="form-select" id="biometricSelect">
        <option value="">Select biometric result</option>
        <option value="true">✓ Biometric Passed (Demo)</option>
        <option value="false">✗ Biometric Failed (Demo)</option>
      </select>
    </div>
  ` : "";

  container.innerHTML = `
    <div class="issuer-form">
      <div class="issuer-badge">
        <i class="fa-solid fa-flask"></i>
        SANDBOX: ${config.issuer}
      </div>

      <div class="field-row">
        <div>
          <label class="form-label">${config.label} Number / ID</label>
          <input
            type="text"
            class="form-control"
            id="identityValueInput"
            placeholder="${config.placeholder}"
            ${config.maxlength ? `maxlength="${config.maxlength}"` : ""}
            autocomplete="off"
          />
        </div>
        <div>
          <label class="form-label">OTP / Auth Verification</label>
          <select class="form-select" id="otpSelect">
            <option value="">Select OTP result</option>
            <option value="true">✓ OTP Passed (Demo)</option>
            <option value="false">✗ OTP Failed (Demo)</option>
          </select>
        </div>
        ${biometricSection ? `<div>${biometricSection}</div>` : ""}
      </div>

      <div class="alert-glass" style="font-size:12px;">
        <i class="fa-solid fa-circle-info me-1"></i>
        Select "OTP Passed" ${config.requiresBiometric ? "and \"Biometric Passed\"" : ""} to simulate successful ${config.issuer} verification.
      </div>
    </div>
  `;
}

function linkIdentity() {
  if (!token) { alert("Session expired. Please login."); window.location.href = "login.html"; return; }
  if (!selectedType) { alert("Please select an identity type."); return; }

  const identityValue = document.getElementById("identityValueInput")?.value.trim();
  const otpVal = document.getElementById("otpSelect")?.value;
  const bioVal = document.getElementById("biometricSelect")?.value;

  if (!identityValue) { alert("Please enter the identity value."); return; }
  if (!otpVal) { alert("Please select an OTP result."); return; }

  const btn = document.getElementById("linkBtn");
  if (btn) { btn.disabled = true; btn.innerHTML = `<span class="spinner-sm me-2"></span>Linking...`; }

  const payload = {
    identities: [{
      identityType:    selectedType,
      identityValue:   selectedType === "PAN" ? identityValue.toUpperCase() : identityValue,
      otpPassed:       otpVal === "true",
      biometricPassed: bioVal === "true"
    }]
  };

  fetch(`${API}/link/do`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify(payload)
  })
    .then(r => r.json())
    .then(data => {
      if (!data.success) { showLinkResult([{ status: "error", message: data.message }]); return; }
      showLinkResult(data.details);
    })
    .catch(() => showLinkResult([{ status: "error", message: "Server or network error" }]))
    .finally(() => {
      if (btn) { btn.disabled = false; btn.innerHTML = `<i class="fa-solid fa-link me-2"></i>Link Identity`; }
    });
}

function showLinkResult(details) {
  const box = document.getElementById("linkResultBox");
  const content = document.getElementById("linkResultContent");
  box.style.display = "";

  let isSuccess = false;

  const items = details.map(d => {
    const ok = d.link === "LINKED" || d.link === "ALREADY_LINKED";
    if (d.link === "LINKED") isSuccess = true;
    const icon = ok ? "✓" : "✗";
    const color = ok ? "var(--accent-green)" : "var(--accent-red)";
    return `
      <div class="link-result-item">
        <div class="link-dot" style="background:${color};"></div>
        <span style="color:${color}; font-weight:600;">${icon} ${d.identityType}</span>
        <span style="color:var(--text-secondary);">— ${d.message}</span>
      </div>
    `;
  }).join("");

  box.className = `result-card ${isSuccess ? "success" : "danger"} mt-4`;
  content.innerHTML = items;

  if (isSuccess) {
    content.innerHTML += `
      <div style="margin-top:14px; padding-top:14px; border-top:1px solid var(--glass-border);">
        <a href="dashboard.html" class="btn btn-primary btn-sm">
          <i class="fa-solid fa-house me-1"></i>Go to Dashboard
        </a>
      </div>
    `;
  }
}
