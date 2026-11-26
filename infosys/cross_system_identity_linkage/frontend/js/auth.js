// frontend/js/auth.js
const API_URL = "http://localhost:5000/api/auth";

/* ===== SIGNUP ===== */
document.getElementById("signupForm")?.addEventListener("submit", async (e) => {
  e.preventDefault();

  const fullName = document.getElementById("fullName")?.value.trim() || "";
  const email = document.getElementById("email").value.trim();
  const phone = document.getElementById("phone").value.trim();
  const password = document.getElementById("password").value;
  const consent = document.getElementById("consent")?.checked;
  const captchaInput = document.getElementById("captchaInput")?.value.trim();
  const captchaError = document.getElementById("captchaError");

  // CAPTCHA check
  if (captchaInput !== window.currentCaptcha) {
    if (captchaError) captchaError.innerText = "Incorrect captcha. Please try again.";
    window.currentCaptcha = genCap();
    document.getElementById("captchaText").innerText = window.currentCaptcha;
    document.getElementById("captchaInput").value = "";
    return;
  }
  if (captchaError) captchaError.innerText = "";

  if (!consent) {
    alert("You must give consent to create an account.");
    return;
  }

  const btn = document.getElementById("submitBtn");
  const btnText = document.getElementById("btnText");
  const btnSpinner = document.getElementById("btnSpinner");

  if (btn) btn.disabled = true;
  if (btnText) btnText.textContent = "Creating account...";
  if (btnSpinner) btnSpinner.style.display = "inline-block";

  try {
    const res = await fetch(`${API_URL}/signup`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ fullName, email, phone, password, consent })
    });

    const data = await res.json();

    if (!res.ok) {
      alert(data.message || "Signup failed");
      return;
    }

    // Save session
    localStorage.setItem("token",     data.token);
    localStorage.setItem("userId",    data.user.id);
    localStorage.setItem("fullName",  data.user.fullName || "");
    localStorage.setItem("userEmail", data.user.email);
    localStorage.setItem("userPhone", data.user.phone);
    localStorage.setItem("unifiedId", data.user.unifiedId);
    localStorage.setItem("loginTime", new Date().toLocaleString());

    // Show success then redirect
    if (btnText) btnText.textContent = `✓ Account created! Your UID: ${data.user.unifiedId}`;
    setTimeout(() => { window.location.href = "dashboard.html"; }, 1800);

  } catch (err) {
    console.error("SIGNUP ERROR:", err);
    alert("Cannot connect to server. Is the backend running?");
  } finally {
    if (btn) btn.disabled = false;
    if (btnSpinner) btnSpinner.style.display = "none";
  }
});

/* ===== LOGIN ===== */
document.getElementById("loginForm")?.addEventListener("submit", async (e) => {
  e.preventDefault();

  const emailOrPhone = document.getElementById("emailOrPhone").value.trim();
  const password = document.getElementById("password").value;
  const captchaInput = document.getElementById("captchaInput")?.value.trim();
  const captchaError = document.getElementById("captchaError");

  if (captchaInput !== window.currentCaptcha) {
    if (captchaError) captchaError.innerText = "Incorrect captcha. Please try again.";
    window.currentCaptcha = genCap();
    document.getElementById("captchaText").innerText = window.currentCaptcha;
    document.getElementById("captchaInput").value = "";
    return;
  }
  if (captchaError) captchaError.innerText = "";

  const btn = document.getElementById("loginBtn");
  const btnText = document.getElementById("loginBtnText");
  const spinner = document.getElementById("loginSpinner");

  if (btn) btn.disabled = true;
  if (btnText) btnText.textContent = "Logging in...";
  if (spinner) spinner.style.display = "inline-block";

  try {
    const res = await fetch(`${API_URL}/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ emailOrPhone, password })
    });

    const data = await res.json();

    if (!res.ok) {
      alert(data.message || "Login failed");
      return;
    }

    localStorage.setItem("token",     data.token);
    localStorage.setItem("userId",    data.user.id);
    localStorage.setItem("fullName",  data.user.fullName || "");
    localStorage.setItem("userEmail", data.user.email);
    localStorage.setItem("userPhone", data.user.phone);
    localStorage.setItem("unifiedId", data.user.unifiedId);
    localStorage.setItem("loginTime", new Date().toLocaleString());

    window.location.href = "dashboard.html";

  } catch (err) {
    console.error("LOGIN ERROR:", err);
    alert("Cannot connect to server. Is the backend running?");
  } finally {
    if (btn) btn.disabled = false;
    if (spinner) spinner.style.display = "none";
    if (btnText) btnText.textContent = "Login to Dashboard";
  }
});

/* ===== CAPTCHA HELPER ===== */
function genCap() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let cap = "";
  for (let i = 0; i < 5; i++) cap += chars[Math.floor(Math.random() * chars.length)];
  return cap;
}

// Initialize on DOMContentLoaded if not already done by inline script
document.addEventListener("DOMContentLoaded", () => {
  if (!window.currentCaptcha) {
    window.currentCaptcha = genCap();
    const el = document.getElementById("captchaText");
    if (el) el.innerText = window.currentCaptcha;
  }
});
