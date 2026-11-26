// backend/utils/hashing.js
const crypto = require("crypto");

function hashIdentity(value, salt) {
  return crypto
    .createHmac("sha256", String(salt))
    .update(String(value).trim())
    .digest("hex");
}

module.exports = { hashIdentity };
