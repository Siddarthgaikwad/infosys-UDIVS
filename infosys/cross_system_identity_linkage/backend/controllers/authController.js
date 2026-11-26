// backend/controllers/authController.js
const User = require("../models/User");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const { logActivity } = require("../utils/activityLogger");

/* Generate a unique Unified ID, e.g. UID-82A91 */
function generateUnifiedId() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let id = "UID-";
  for (let i = 0; i < 5; i++) {
    id += chars[Math.floor(Math.random() * chars.length)];
  }
  return id;
}

/* Ensure uniqueness by retrying if collision */
async function createUniqueUnifiedId() {
  let uid;
  let attempts = 0;
  do {
    uid = generateUnifiedId();
    const existing = await User.findOne({ unifiedId: uid });
    if (!existing) return uid;
    attempts++;
  } while (attempts < 10);
  // Fallback: use crypto hex suffix to guarantee uniqueness
  return "UID-" + crypto.randomBytes(3).toString("hex").toUpperCase();
}

exports.signupUser = async (req, res) => {
  try {
    const { fullName, email, phone, password, consent } = req.body;

    if (!consent) return res.status(400).json({ message: "Consent required." });
    if (!email || !phone || !password) return res.status(400).json({ message: "All fields required." });

    const passwordRegex = /^(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&]).{8,16}$/;
    if (!passwordRegex.test(password)) {
      return res.status(400).json({ message: "Password does not meet requirements." });
    }

    const exists = await User.findOne({ $or: [{ email }, { phone }] });
    if (exists) return res.status(400).json({ message: "Email or phone already registered." });

    const hash = await bcrypt.hash(password, 10);
    const unifiedId = await createUniqueUnifiedId();

    const user = new User({
      fullName: fullName || "",
      email,
      phone,
      passwordHash: hash,
      consentGiven: consent,
      unifiedId
    });
    await user.save();

    await logActivity(user._id, "ACCOUNT_CREATED", {
      unifiedId,
      email: user.email
    });

    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET || "SECRET123", { expiresIn: "8h" });
    return res.json({
      message: "Signup successful",
      token,
      user: {
        id: user._id,
        fullName: user.fullName,
        email: user.email,
        phone: user.phone,
        unifiedId: user.unifiedId
      }
    });
  } catch (err) {
    console.error("SIGNUP ERROR:", err);
    return res.status(500).json({ message: "Server error", error: err.message });
  }
};

exports.loginUser = async (req, res) => {
  try {
    const { emailOrPhone, password } = req.body;
    if (!emailOrPhone || !password) return res.status(400).json({ message: "Email/Phone and password required." });

    const user = await User.findOne({ $or: [{ email: emailOrPhone }, { phone: emailOrPhone }] });
    if (!user) return res.status(400).json({ message: "User not found." });

    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) return res.status(400).json({ message: "Incorrect password." });

    await logActivity(user._id, "USER_LOGIN", { email: user.email });

    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET || "SECRET123", { expiresIn: "8h" });
    return res.json({
      message: "Login successful",
      token,
      user: {
        id: user._id,
        fullName: user.fullName,
        email: user.email,
        phone: user.phone,
        unifiedId: user.unifiedId
      }
    });
  } catch (err) {
    console.error("LOGIN ERROR:", err);
    return res.status(500).json({ message: "Server error", error: err.message });
  }
};
