// backend/controllers/verifyController.js
const Linked = require("../models/LinkedIdentities");
const User = require("../models/User");
const { hashIdentity } = require("../utils/hashing");
const { generateZKP } = require("../utils/zkpSimulator");
const { logActivity } = require("../utils/activityLogger");

/* Assurance weights — higher = more trusted identity source */
const ASSURANCE_WEIGHT = {
  AADHAAR:    40,
  PAN:        35,
  ABHA:       30,
  DL:         20,
  PHONE:      15,
  DIGILOCKER: 10
};

/* Format validators */
const FORMAT_VALIDATORS = {
  AADHAAR:    v => /^\d{12}$/.test(v),
  PAN:        v => /^[A-Z]{5}[0-9]{4}[A-Z]$/.test(v),
  PHONE:      v => /^\d{10}$/.test(v),
  ABHA:       v => /^\d{4}-\d{4}-\d{4}-\d{2}$/.test(v),
  DL:         v => /^[A-Z]{2}\d{2}[A-Z0-9]{4,15}$/.test(String(v).toUpperCase()),
  DIGILOCKER: v => v && v.length >= 4
};

exports.verifyIdentities = async (req, res) => {
  try {
    const verifierId = req.user.id;
    const verifier = await User.findById(verifierId);

    let { identities } = req.body;
    identities = identities.filter(i => i.identityType && i.identityValue);

    if (identities.length < 2) {
      return res.json({ success: false, message: "At least two identities are required" });
    }

    /* ===== FORMAT VALIDATION ===== */
    for (const i of identities) {
      const validate = FORMAT_VALIDATORS[i.identityType];
      if (!validate || !validate(i.identityValue)) {
        return res.json({
          success: true,
          belong: false,
          title: "Invalid Format",
          message: `${i.identityType} format is invalid`,
          trustScore: 0,
          confidence: "N/A",
          zkp: null
        });
      }
    }

    /* ===== MATCHING ===== */
    let matchedWeight = 0;
    let totalWeight = 0;
    let failed = [];
    let targetUserId = null;

    for (const item of identities) {
      const { identityType, identityValue } = item;
      const weight = ASSURANCE_WEIGHT[identityType] || 0;
      totalWeight += weight;

      const records = await Linked.find({ identityType, status: "ACTIVE" });

      if (!records.length) {
        failed.push(`${identityType}: not linked in system`);
        continue;
      }

      let identityMatched = false;
      let identityBelongsToTarget = false;

      for (const rec of records) {
        const hashed = hashIdentity(String(identityValue).trim(), rec.salt);
        if (hashed === rec.hashedIdentifier) {
          identityMatched = true;
          if (!targetUserId) targetUserId = rec.userId.toString();
          if (rec.userId.toString() === targetUserId) {
            identityBelongsToTarget = true;
            matchedWeight += weight;
            break;
          }
        }
      }

      if (!identityMatched) failed.push(`${identityType}: value mismatch`);
      else if (!identityBelongsToTarget) failed.push(`${identityType}: belongs to different person`);
    }

    const trustScore = totalWeight > 0 ? Math.round((matchedWeight / totalWeight) * 100) : 0;
    let confidence = "LOW";
    if (trustScore >= 80) confidence = "HIGH";
    else if (trustScore >= 50) confidence = "MEDIUM";

    if (failed.length || !targetUserId) {
      await logActivity(verifierId, "IDENTITY_VERIFIED", {
        verifierEmail: verifier.email,
        identitiesChecked: identities.map(i => i.identityType),
        trustScore,
        confidence,
        result: "NOT_SAME"
      });

      return res.json({
        success: true,
        belong: false,
        title: "Not Same Person",
        message: failed.join(", "),
        trustScore,
        confidence,
        zkp: generateZKP(false)
      });
    }

    const targetUser = await User.findById(targetUserId);

    await logActivity(verifierId, "IDENTITY_VERIFIED", {
      verifierEmail: verifier.email,
      targetUserId: targetUser._id.toString(),
      targetUserEmail: targetUser.email,
      identitiesChecked: identities.map(i => i.identityType),
      trustScore,
      confidence: "HIGH",
      result: "SAME"
    });

    return res.json({
      success: true,
      belong: true,
      title: "Same Person",
      message: "All identities belong to the same person",
      trustScore,
      confidence: "HIGH",
      zkp: generateZKP(true)
    });

  } catch (err) {
    console.error("VERIFY ERROR:", err);
    return res.status(500).json({ message: "Verification failed" });
  }
};
