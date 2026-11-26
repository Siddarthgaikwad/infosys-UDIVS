// backend/models/User.js
const mongoose = require("mongoose");

const UserSchema = new mongoose.Schema({
  fullName: { type: String, default: "" },
  email: { type: String, required: true, unique: true },
  phone: { type: String, required: true, unique: true },
  passwordHash: { type: String, required: true },
  consentGiven: { type: Boolean, required: true },
  unifiedId: { type: String, unique: true, sparse: true },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model("User", UserSchema);
