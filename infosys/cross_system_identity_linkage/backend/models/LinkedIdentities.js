// backend/models/LinkedIdentities.js
const mongoose = require("mongoose");

const LinkedSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  },

  identityType: {
    type: String,
    enum: ["AADHAAR", "PAN", "ABHA", "PHONE", "DL", "DIGILOCKER"],
    required: true
  },

  hashedIdentifier: {
    type: String,
    required: true
  },

  salt: {
    type: String,
    required: true
  },

  verifiedBy: {
    type: String,
    required: true
  },

  assuranceLevel: {
    type: String,
    enum: ["LOW", "MEDIUM", "HIGH"],
    required: true
  },

  status: {
    type: String,
    enum: ["ACTIVE", "REVOKED"],
    default: "ACTIVE"
  },

  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model("LinkedIdentities", LinkedSchema);
