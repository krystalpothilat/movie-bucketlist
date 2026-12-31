const crypto = require('crypto');

const CODE_LENGTH = 8;
const CODE_COUNT = 36n ** BigInt(CODE_LENGTH); // ~2.8 trillion

const hmac = (text) => {
  const secret = process.env.JOIN_CODE_SECRET;
  if (!secret) {
    throw new Error('JOIN_CODE_SECRET is not set');
  }
  return crypto.createHmac('sha256', secret).update(text).digest('hex');
};

// Deterministic hash so we can look codes up directly by the hash (O(1) via
// the unique index on joinCodeHash), instead of bcrypt-comparing against
// every shared list. Security still holds: without JOIN_CODE_SECRET, a
// leaked joinCodeHash can't be reversed or brute-forced offline.
const hashJoinCode = (code) => hmac(code.trim().toUpperCase());

// Works out a list's code from the secret, so the same one can be shown again
// without storing it. A higher version gives a new code. The lowercase prefix
// keeps this apart from hashJoinCode, which only hashes uppercase text.
const getJoinCode = (listId, version) =>
  (BigInt(`0x${hmac(`join-code:${listId}:${version}`)}`) % CODE_COUNT)
    .toString(36)
    .toUpperCase()
    .padStart(CODE_LENGTH, '0');

module.exports = { hashJoinCode, getJoinCode };
