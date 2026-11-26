// backend/controllers/dashboardController.js
const User = require("../models/User");
const Linked = require("../models/LinkedIdentities");
const ConsentRequest = require("../models/ConsentRequest");

const ALL_IDENTITY_TYPES = ["AADHAAR", "PAN", "ABHA", "PHONE", "DL", "DIGILOCKER"];

const ASSURANCE_LABELS = {
  HIGH: "High",
  MEDIUM: "Medium",
  LOW: "Low"
};

/* ============================================================
   GET /api/dashboard/profile
   Returns user's profile + all identity card statuses
   ============================================================ */
exports.getMyProfile = async (req, res) => {
  try {
    const userId = req.user.id;
    const user = await User.findById(userId).select("-passwordHash");

    if (!user) return res.status(404).json({ message: "User not found." });

    // Fetch all linked identities (any status)
    const linkedRecords = await Linked.find({ userId }).sort({ createdAt: -1 });

    // Build identity card data for all 6 types
    const identityCards = ALL_IDENTITY_TYPES.map(type => {
      const activeRecord = linkedRecords.find(r => r.identityType === type && r.status === "ACTIVE");
      const revokedRecord = !activeRecord && linkedRecords.find(r => r.identityType === type && r.status === "REVOKED");

      if (activeRecord) {
        return {
          type,
          status: "VERIFIED",
          assuranceLevel: activeRecord.assuranceLevel,
          assuranceLabel: ASSURANCE_LABELS[activeRecord.assuranceLevel] || activeRecord.assuranceLevel,
          verifiedBy: activeRecord.verifiedBy,
          linkedDate: activeRecord.createdAt
        };
      } else if (revokedRecord) {
        return {
          type,
          status: "REVOKED",
          assuranceLevel: revokedRecord.assuranceLevel,
          assuranceLabel: ASSURANCE_LABELS[revokedRecord.assuranceLevel] || revokedRecord.assuranceLevel,
          verifiedBy: revokedRecord.verifiedBy,
          linkedDate: revokedRecord.createdAt
        };
      } else {
        return {
          type,
          status: "NOT_LINKED",
          assuranceLevel: null,
          assuranceLabel: null,
          verifiedBy: null,
          linkedDate: null
        };
      }
    });

    // Count pending consent requests
    const pendingConsentCount = await ConsentRequest.countDocuments({ userId, status: "PENDING" });

    // Trust score (based on active HIGH+MEDIUM identities)
    const activeRecords = linkedRecords.filter(r => r.status === "ACTIVE");
    const weights = { HIGH: 30, MEDIUM: 15, LOW: 5 };
    const maxPossibleScore = ALL_IDENTITY_TYPES.length * 30; // if all were HIGH
    const earnedScore = activeRecords.reduce((sum, r) => sum + (weights[r.assuranceLevel] || 0), 0);
    const trustScore = Math.min(100, Math.round((earnedScore / maxPossibleScore) * 100));

    return res.json({
      success: true,
      profile: {
        fullName: user.fullName,
        email: user.email,
        phone: user.phone,
        unifiedId: user.unifiedId,
        createdAt: user.createdAt,
        trustScore,
        pendingConsentCount,
        linkedCount: activeRecords.length,
        identityCards
      }
    });

  } catch (err) {
    console.error("DASHBOARD ERROR:", err);
    return res.status(500).json({ message: "Server error" });
  }
};
