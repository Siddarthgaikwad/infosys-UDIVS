// backend/routes/dashboardRoutes.js
const express = require("express");
const router = express.Router();
const auth = require("../middleware/authMiddleware");
const { getMyProfile } = require("../controllers/dashboardController");

// User profile + linked identity status
router.get("/profile", auth, getMyProfile);

module.exports = router;
