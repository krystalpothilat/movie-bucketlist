const { rateLimit, ipKeyGenerator } = require('express-rate-limit');

const FIFTEEN_MINUTES = 15 * 60 * 1000;
const HOUR = 60 * 60 * 1000;

const authMessage = (message) => ({ success: false, message });

// Slows down password guessing. Only failed attempts count.
const loginLimiter = rateLimit({
  windowMs: FIFTEEN_MINUTES,
  max: 10,
  skipSuccessfulRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
  message: authMessage('Too many attempts. Try again in 15 minutes.'),
});

const registerLimiter = rateLimit({
  windowMs: HOUR,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: authMessage('Too many new accounts. Try again later.'),
});

// Slows down guessing of invite codes
const joinCodeLimiter = rateLimit({
  windowMs: FIFTEEN_MINUTES,
  max: 10,
  keyGenerator: (req) => req.user?.id || ipKeyGenerator(req.ip),
  standardHeaders: true,
  legacyHeaders: false,
  message: 'Too many join attempts. Please try again later.',
});

module.exports = { loginLimiter, registerLimiter, joinCodeLimiter };
