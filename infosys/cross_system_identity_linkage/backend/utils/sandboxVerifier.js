// backend/utils/sandboxVerifier.js
// ⚠️ SANDBOX / DEMO ISSUER VERIFICATION LAYER
// This does NOT connect to any real government or private database.
// All verifications are simulated for prototype demonstration purposes.

async function verifyWithIssuer(identityType, checks) {
  const issuerMap = {
    AADHAAR:   { issuer: "UIDAI [Sandbox]",                  level: "HIGH"   },
    PAN:       { issuer: "Income Tax Dept [Sandbox]",         level: "HIGH"   },
    ABHA:      { issuer: "ABDM [Sandbox]",                    level: "HIGH"   },
    DL:        { issuer: "Transport Dept [Sandbox]",          level: "MEDIUM" },
    DIGILOCKER:{ issuer: "MeitY DigiLocker [Sandbox]",        level: "MEDIUM" }
  };

  const config = issuerMap[identityType];
  if (!config) return { verified: false };

  // Aadhaar: OTP + Biometric required
  if (identityType === "AADHAAR") {
    if (!checks.otpPassed || !checks.biometricPassed) return { verified: false };
  }

  // PAN: OTP via registered mobile
  if (identityType === "PAN") {
    if (!checks.otpPassed) return { verified: false };
  }

  // ABHA: Health ID OTP login
  if (identityType === "ABHA") {
    if (!checks.otpPassed) return { verified: false };
  }

  // DL: OTP on registered mobile
  if (identityType === "DL") {
    if (!checks.otpPassed) return { verified: false };
  }

  // DigiLocker: Govt SSO
  if (identityType === "DIGILOCKER") {
    if (!checks.otpPassed) return { verified: false };
  }

  return {
    verified: true,
    issuer: config.issuer,
    assuranceLevel: config.level
  };
}

module.exports = { verifyWithIssuer };
