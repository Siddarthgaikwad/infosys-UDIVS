const Activity = require("../models/ActivityLog");

async function logActivity(actor, eventType, details = {}) {
  try {
    await Activity.create({
      actor: String(actor),
      eventType,
      details
    });
  } catch (err) {
    console.error("ACTIVITY LOG ERROR:", err.message);
  }
}

module.exports = { logActivity };
