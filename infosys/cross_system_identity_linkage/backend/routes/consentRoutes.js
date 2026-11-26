// backend/routes/consentRoutes.js
const express = require("express");
const router = express.Router();
const auth = require("../middleware/authMiddleware");
const {
  createRequest,
  getUserPendingRequests,
  resolveRequest,
  getOrgResult,
  getUserConsentHistory
} = require("../controllers/consentController");

// Organization submits a request (no auth — public org portal)
router.post("/request", createRequest);

// User views pending requests (JWT auth)
router.get("/pending", auth, getUserPendingRequests);

// User views consent history (JWT auth)
router.get("/history", auth, getUserConsentHistory);

// User resolves (approve/deny) a request (JWT auth)
router.post("/resolve/:id", auth, resolveRequest);

// Organization polls result by requestId (no auth — org uses requestId)
router.get("/result/:requestId", getOrgResult);

module.exports = router;
