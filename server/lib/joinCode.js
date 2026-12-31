const crypto = require('crypto');

// Deterministic hash so we can look codes up directly by the hash (O(1) via
// the unique index on joinCodeHash), instead of bcrypt-comparing against
// every shared list. Security still holds: without JOIN_CODE_SECRET, a
// leaked joinCodeHash can't be reversed or brute-forced offline.
function hashJoinCode(code) {
  const secret = process.env.JOIN_CODE_SECRET;
  if (!secret) {
    throw new Error('JOIN_CODE_SECRET is not set');
  }
  return crypto
    .createHmac('sha256', secret)
    .update(code.trim().toUpperCase())
    .digest('hex');
}

function generateJoinCode() {
  // 8 chars from base36 (0-9, A-Z) -> ~2.8 trillion possibilities.
  // crypto, because Math.random can be predicted.
  return Array.from({ length: 8 }, () =>
    crypto.randomInt(36).toString(36).toUpperCase()
  ).join('');
}

module.exports = { hashJoinCode, generateJoinCode };
