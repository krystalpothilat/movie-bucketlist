const express = require('express');
const router = express.Router();
const passport = require('../lib/passport');
const bcrypt = require('bcrypt');
const prisma = require('../lib/prisma');
const { signToken } = require('../lib/jwt');
const CLIENT_URL = require('../lib/clientUrl');
const { cleanText } = require('../lib/text');
const { loginLimiter, registerLimiter } = require('../lib/rateLimits');

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 8;

// Google OAuth
router.get(
  '/google',
  passport.authenticate('google', {
    scope: ['profile', 'email'],
    session: false,
  })
);

// Google OAuth callback
router.get(
  '/google/callback',
  passport.authenticate('google', {
    failureRedirect: `${CLIENT_URL}/login?error=google`,
    session: false,
  }),
  (req, res) => {
    const token = signToken(req.user);

    // After a #, so the token never reaches server logs
    res.redirect(`${CLIENT_URL}/#token=${token}`);
  }
);

// Password login
router.post('/login', loginLimiter, (req, res, next) => {
  passport.authenticate('local', { session: false }, (err, user, info) => {
    if (err)
      return res.status(500).json({ success: false, message: 'Server error.' });

    if (!user)
      return res.status(401).json({
        success: false,
        message: info?.message || 'Invalid credentials.',
      });

    const token = signToken(user);

    res.json({
      success: true,
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
      },
    });
  })(req, res, next);
});

// Password register
router.post('/register', registerLimiter, async (req, res) => {
  const { password } = req.body;
  const email = cleanText(req.body.email).toLowerCase();
  const name = cleanText(req.body.name);

  if (!EMAIL_PATTERN.test(email)) {
    return res
      .status(400)
      .json({ success: false, message: 'Enter a valid email address.' });
  }
  if (typeof password !== 'string' || password.length < MIN_PASSWORD_LENGTH) {
    return res.status(400).json({
      success: false,
      message: `Use a password with at least ${MIN_PASSWORD_LENGTH} characters.`,
    });
  }

  try {
    const existing = await prisma.user.findUnique({ where: { email } });

    if (existing) {
      return res.status(400).json({
        success: false,
        message:
          existing.authProvider === 'google'
            ? 'This email is registered with Google. Please log in with Google.'
            : 'An account with this email already exists.',
      });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const user = await prisma.user.create({
      data: {
        email,
        name,
        passwordHash,
        authProvider: 'password',
      },
    });

    const token = signToken(user);

    res.json({
      success: true,
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
      },
    });
  } catch (err) {
    console.error('Error registering:', err);
    res.status(500).json({ success: false });
  }
});

// Get current user
router.get('/me', (req, res) => {
  if (!req.user) return res.json({ user: null });

  res.json({
    user: {
      id: req.user.id,
      name: req.user.name,
      email: req.user.email,
    },
  });
});

// Logout
router.post('/logout', (req, res) => {
  res.json({ success: true });
});

module.exports = router;
