// backend/controllers/consentController.js
const ConsentRequest = require("../models/ConsentRequest");
const User = require("../models/User");
const Linked = require("../models/LinkedIdentities");
const { logActivity } = require("../utils/activityLogger");

/* ================================================================
   STEP 1 — Organization submits a consent request
   POST /api/consent/request
   Body: { organizationName, orgType, orgPurpose, unifiedId, requestedFields }
   No auth required (public-facing org portal)
   ================================================================ */
exports.createRequest = async (req, res) => {
  try {
    const { organizationName, orgType, orgPurpose, unifiedId, requestedFields } = req.body;

    if (!organizationName || !unifiedId || !requestedFields || requestedFields.length === 0) {
      return res.status(400).json({ message: "organizationName, unifiedId and requestedFields are required." });
    }

    // Resolve the user from unifiedId
    const user = await User.findOne({ unifiedId: unifiedId.toUpperCase().trim() });
    if (!user) {
      return res.status(404).json({ message: "No user found with that Unified ID." });
    }

    const consentReq = await ConsentRequest.create({
      organizationName,
      orgType: orgType || "OTHER",
      orgPurpose: orgPurpose || "",
      unifiedId: unifiedId.toUpperCase().trim(),
      userId: user._id,
      requestedFields
    });

    await logActivity(user._id, "CONSENT_REQUEST_RECEIVED", {
      organizationName,
      orgType,
      requestedFields,
      requestId: consentReq._id.toString()
    });

    return res.json({
      success: true,
      message: "Consent request submitted. Awaiting user approval.",
      requestId: consentReq._id,
      status: "PENDING"
    });

  } catch (err) {
    console.error("CONSENT CREATE ERROR:", err);
    return res.status(500).json({ message: "Server error" });
  }
};

/* ================================================================
   STEP 2 — User fetches their pending consent requests
   GET /api/consent/pending
   JWT auth required
   ================================================================ */
exports.getUserPendingRequests = async (req, res) => {
  try {
    const userId = req.user.id;
    const requests = await ConsentRequest.find({ userId, status: "PENDING" })
      .sort({ requestedAt: -1 })
      .limit(50);

    return res.json({ success: true, requests });
  } catch (err) {
    console.error("CONSENT FETCH ERROR:", err);
    return res.status(500).json({ message: "Server error" });
  }
};

/* ================================================================
   STEP 3 — User resolves (approves or denies) a request
   POST /api/consent/resolve/:id
   Body: { decision: "APPROVED" | "DENIED" }
   JWT auth required
   ================================================================ */
exports.resolveRequest = async (req, res) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;
    const { decision } = req.body;

    if (!["APPROVED", "DENIED"].includes(decision)) {
      return res.status(400).json({ message: "Decision must be APPROVED or DENIED." });
    }

    const consentReq = await ConsentRequest.findOne({ _id: id, userId });
    if (!consentReq) {
      return res.status(404).json({ message: "Consent request not found or does not belong to you." });
    }
    if (consentReq.status !== "PENDING") {
      return res.status(400).json({ message: "This request has already been resolved." });
    }

    consentReq.status = decision;
    consentReq.resolvedAt = new Date();

    /* ---- If APPROVED: build minimal verification result ---- */
    if (decision === "APPROVED") {
      const linkedRecords = await Linked.find({ userId, status: "ACTIVE" });
      const verifiedTypes = linkedRecords.map(r => r.identityType);

      const result = {
        unifiedId: consentReq.unifiedId,
        organizationName: consentReq.organizationName,
        requestedFields: consentReq.requestedFields,
        verificationDate: new Date().toISOString(),
        items: []
      };

      // Map requested fields to identity types and check if verified
      const fieldToIdentityMap = {
        AADHAAR: "AADHAAR",
        PAN: "PAN",
        ABHA: "ABHA",
        PHONE: "PHONE",
        DL: "DL",
        DIGILOCKER: "DIGILOCKER",
        // Non-identity fields (supplied from user record)
        NAME: "NAME",
        EMAIL: "EMAIL",
        ADDRESS: "ADDRESS"
      };

      const user = await User.findById(userId);

      for (const field of consentReq.requestedFields) {
        const identityType = fieldToIdentityMap[field] || field;

        if (field === "NAME") {
          result.items.push({
            field: "NAME",
            status: user.fullName ? "VERIFIED" : "NOT_AVAILABLE",
            value: user.fullName || null
          });
        } else if (field === "EMAIL") {
          result.items.push({
            field: "EMAIL",
            status: "VERIFIED",
            value: user.email
          });
        } else if (field === "ADDRESS") {
          // Address is not stored — this would be from Aadhaar/DL in real system
          const aadhaarLinked = verifiedTypes.includes("AADHAAR");
          result.items.push({
            field: "ADDRESS",
            status: aadhaarLinked ? "VERIFIED_VIA_AADHAAR" : "NOT_AVAILABLE",
            note: aadhaarLinked ? "Address verification through Aadhaar [Sandbox]" : "Aadhaar not linked"
          });
        } else {
          const isVerified = verifiedTypes.includes(identityType);
          const record = linkedRecords.find(r => r.identityType === identityType);
          result.items.push({
            field,
            status: isVerified ? "VERIFIED" : "NOT_LINKED",
            verifiedBy: record ? record.verifiedBy : null,
            assuranceLevel: record ? record.assuranceLevel : null
          });
        }
      }

      // Overall result
      const allVerified = result.items.every(i =>
        i.status === "VERIFIED" || i.status === "VERIFIED_VIA_AADHAAR"
      );
      const anyVerified = result.items.some(i =>
        i.status === "VERIFIED" || i.status === "VERIFIED_VIA_AADHAAR"
      );
      result.overallStatus = allVerified ? "SUCCESS" : anyVerified ? "PARTIAL" : "FAILED";

      consentReq.verificationResult = result;
    }

    await consentReq.save();

    await logActivity(userId, decision === "APPROVED" ? "CONSENT_GRANTED" : "CONSENT_DENIED", {
      organizationName: consentReq.organizationName,
      requestedFields: consentReq.requestedFields,
      requestId: consentReq._id.toString()
    });

    return res.json({
      success: true,
      message: `Request ${decision.toLowerCase()} successfully.`,
      status: decision
    });

  } catch (err) {
    console.error("CONSENT RESOLVE ERROR:", err);
    return res.status(500).json({ message: "Server error" });
  }
};

/* ================================================================
   STEP 4 — Organization polls result by requestId
   GET /api/consent/result/:requestId
   No auth (org uses their requestId)
   ================================================================ */
exports.getOrgResult = async (req, res) => {
  try {
    const { requestId } = req.params;
    const consentReq = await ConsentRequest.findById(requestId);

    if (!consentReq) {
      return res.status(404).json({ message: "Request not found. Check your Request ID." });
    }

    if (consentReq.status === "PENDING") {
      return res.json({
        success: true,
        status: "PENDING",
        message: "Awaiting user consent. Please check back later.",
        requestId,
        organizationName: consentReq.organizationName
      });
    }

    if (consentReq.status === "DENIED") {
      return res.json({
        success: true,
        status: "DENIED",
        message: "The user has denied this consent request. No data is available.",
        requestId,
        organizationName: consentReq.organizationName
      });
    }

    // APPROVED
    return res.json({
      success: true,
      status: "APPROVED",
      requestId,
      organizationName: consentReq.organizationName,
      result: consentReq.verificationResult
    });

  } catch (err) {
    console.error("CONSENT RESULT ERROR:", err);
    return res.status(500).json({ message: "Server error" });
  }
};

/* ================================================================
   GET all consent requests for a user (history)
   GET /api/consent/history
   ================================================================ */
exports.getUserConsentHistory = async (req, res) => {
  try {
    const userId = req.user.id;
    const requests = await ConsentRequest.find({ userId })
      .sort({ requestedAt: -1 })
      .limit(100);
    return res.json({ success: true, requests });
  } catch (err) {
    console.error("CONSENT HISTORY ERROR:", err);
    return res.status(500).json({ message: "Server error" });
  }
};
