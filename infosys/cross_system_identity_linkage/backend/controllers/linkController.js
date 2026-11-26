// backend/controllers/linkController.js
const Linked = require("../models/LinkedIdentities");
const { verifyWithIssuer } = require("../utils/sandboxVerifier");
const { hashIdentity } = require("../utils/hashing");
const { logActivity } = require("../utils/activityLogger");

/* ============================================================
   FORMAT VALIDATORS
   ============================================================ */
const FORMAT_VALIDATORS = {
  AADHAAR:    v => /^\d{12}$/.test(v),
  PAN:        v => /^[A-Z]{5}[0-9]{4}[A-Z]$/.test(v),
  ABHA:       v => /^\d{4}-\d{4}-\d{4}-\d{2}$/.test(v),
  PHONE:      v => /^\d{10}$/.test(v),
  DL:         v => /^[A-Z]{2}\d{2}[A-Z0-9]{4,15}$/.test(String(v).toUpperCase()),
  DIGILOCKER: v => v && String(v).length >= 4
};

const FORMAT_MESSAGES = {
  AADHAAR:    "Invalid Aadhaar format (12 digits required)",
  PAN:        "Invalid PAN format (e.g. ABCDE1234F)",
  ABHA:       "Invalid ABHA format (XXXX-XXXX-XXXX-XX)",
  PHONE:      "Invalid phone format (10 digits required)",
  DL:         "Invalid Driving Licence format (e.g. MH02AB123456)",
  DIGILOCKER: "Invalid DigiLocker ID (min 4 characters)"
};

/* ============================================================
   LINK IDENTITIES CONTROLLER
   ============================================================ */
exports.linkIdentities = async (req, res) => {
  try {
    const userId = req.user.id;
    const { identities } = req.body;

    if (!Array.isArray(identities) || identities.length === 0) {
      return res.status(400).json({ success: false, message: "No identities provided" });
    }

    const results = [];

    for (const item of identities) {
      const { identityType, identityValue, otpPassed, biometricPassed } = item;

      const status = {
        identityType,
        format: "PASSED",
        issuer: "NOT_CHECKED",
        link: "NOT_CHECKED",
        message: ""
      };

      /* -------- FORMAT VALIDATION -------- */
      const validator = FORMAT_VALIDATORS[identityType];
      if (!validator || !identityValue || !validator(String(identityValue).trim())) {
        status.format = "FAILED";
        status.message = FORMAT_MESSAGES[identityType] || "Invalid format";
        results.push(status);
        continue;
      }

      /* -------- ISSUER VERIFICATION (Sandbox/Demo) -------- */
      let issuerResult = { verified: false };

      if (identityType === "PHONE") {
        issuerResult = {
          verified: otpPassed === true,
          issuer: "Telecom Provider [Sandbox]",
          assuranceLevel: "MEDIUM"
        };
      } else {
        issuerResult = await verifyWithIssuer(identityType, { otpPassed, biometricPassed });
      }

      if (!issuerResult || issuerResult.verified !== true) {
        status.issuer = "FAILED";
        status.message = "Sandbox issuer verification failed — try again with OTP/biometric confirmed";
        results.push(status);
        continue;
      }

      status.issuer = "PASSED";

      /* -------- DUPLICATE CHECK -------- */
      const exists = await Linked.findOne({ userId, identityType, status: "ACTIVE" });
      if (exists) {
        status.link = "ALREADY_LINKED";
        status.message = "Identity already linked to your account";
        results.push(status);
        continue;
      }

      /* -------- STORE SECURELY (HMAC-SHA256) -------- */
      const salt = Date.now().toString() + Math.random().toString(36);
      const hashedIdentifier = hashIdentity(String(identityValue).trim(), salt);

      await Linked.create({
        userId,
        identityType,
        hashedIdentifier,
        salt,
        verifiedBy: issuerResult.issuer,
        assuranceLevel: issuerResult.assuranceLevel
      });

      await logActivity(userId, "IDENTITY_LINKED", {
        identityType,
        verifiedBy: issuerResult.issuer,
        assuranceLevel: issuerResult.assuranceLevel
      });

      status.link = "LINKED";
      status.message = `${identityType} linked successfully via ${issuerResult.issuer}`;
      results.push(status);
    }

    return res.json({ success: true, message: "Linking process completed", details: results });

  } catch (err) {
    console.error("LINK ERROR:", err);
    return res.status(500).json({ success: false, message: "Server error during linking" });
  }
};
