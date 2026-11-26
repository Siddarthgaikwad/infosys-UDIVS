// frontend/js/unlink.js
const API = "http://localhost:5000/api";
const token = localStorage.getItem("token");

let selectedUnlinkType = null;
let selectedUnlinkCard = null;

function selectUnlinkType(type, cardEl) {
  if (selectedUnlinkCard) selectedUnlinkCard.classList.remove("selected");
  selectedUnlinkCard = cardEl;
  selectedUnlinkType = type;
  cardEl.classList.add("selected");

  document.getElementById("unlinkFormContainer").style.display = "";

  // Clear old inputs
  const container = document.getElementById("unlinkInputs");
  container.innerHTML = `
    <div class="col-md-6">
      <label class="form-label">${type} Value (to confirm ownership)</label>
      <input
        class="form-control"
        id="unlinkValueInput"
        placeholder="Enter your ${type} value to confirm"
        autocomplete="off"
      />
      <div style="font-size:12px; color:var(--text-muted); margin-top:6px;">
        We verify this matches your stored hash before unlinking.
      </div>
    </div>
  `;

  // Hide previous result
  document.getElementById("unlinkResult").style.display = "none";
}

function runUnlink() {
  if (!token) { alert("Session expired. Please login."); window.location.href = "login.html"; return; }
  if (!selectedUnlinkType) { alert("Please select an identity type."); return; }

  const value = document.getElementById("unlinkValueInput")?.value.trim();
  if (!value) { alert("Please enter the identity value to confirm ownership."); return; }

  const btn = document.getElementById("unlinkBtn");
  if (btn) { btn.disabled = true; btn.innerHTML = `<span class="spinner-sm me-2"></span>Revoking...`; }

  fetch(`${API}/unlink/run`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify({
      identities: [{
        identityType: selectedUnlinkType,
        identityValue: selectedUnlinkType === "PAN" ? value.toUpperCase() : value
      }]
    })
  })
    .then(res => res.json())
    .then(d => renderUnlinkResult(d.success, d.details))
    .catch(() => renderUnlinkResult(false, ["❌ Server error during unlink"]))
    .finally(() => {
      if (btn) {
        btn.disabled = false;
        btn.innerHTML = `<i class="fa-solid fa-unlink me-2"></i>Revoke & Unlink`;
      }
    });
}

function renderUnlinkResult(success, details) {
  const box = document.getElementById("unlinkResult");
  const card = document.getElementById("unlinkResultCard");
  const title = document.getElementById("unlinkTitle");
  const list  = document.getElementById("unlinkList");

  box.style.display = "";
  card.className = `result-card ${success ? "success" : "danger"}`;
  title.textContent = success ? "Unlink Result" : "Unlink Failed";
  list.innerHTML = "";

  (details || []).forEach(msg => {
    const li = document.createElement("li");
    li.style.color = msg.startsWith("✅") ? "var(--accent-green)" : "var(--accent-red)";
    li.style.fontWeight = "500";
    li.style.marginBottom = "6px";
    li.textContent = msg;
    list.appendChild(li);
  });

  if (success) {
    list.innerHTML += `
      <li style="margin-top:12px;">
        <a href="dashboard.html" style="color:var(--accent-blue); font-weight:600; font-size:13px;">
          <i class="fa-solid fa-house me-1"></i>Return to Dashboard
        </a>
      </li>
    `;
  }
}
