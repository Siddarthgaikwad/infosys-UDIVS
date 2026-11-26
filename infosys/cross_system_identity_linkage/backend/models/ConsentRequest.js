// backend/models/ConsentRequest.js
const mongoose = require("mongoose");

const ConsentRequestSchema = new mongoose.Schema({
  // Organization info
  organizationName: { type: String, required: true },
  orgType: {
    type: String,
    enum: ["BANK", "HOSPITAL", "INSURANCE", "GOVT", "OTHER"],
    default: "OTHER"
  },
  orgPurpose: { type: String, default: "" },

  // Target user (resolved from unifiedId)
  unifiedId: { type: String, required: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },

  // What the org is requesting
  requestedFields: [{ type: String }], // e.g. ["PAN", "NAME", "ADDRESS", "PHONE"]

  // Consent decision
  status: {
    type: String,
    enum: ["PENDING", "APPROVED", "DENIED"],
    default: "PENDING"
  },

  // Result (populated after approval)
  verificationResult: { type: mongoose.Schema.Types.Mixed, default: null },

  requestedAt: { type: Date, default: Date.now },
  resolvedAt: { type: Date, default: null }
});

module.exports = mongoose.model("ConsentRequest", ConsentRequestSchema);
