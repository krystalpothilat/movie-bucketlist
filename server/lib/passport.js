const passport = require('passport');
const GoogleStrategy = require('passport-google-oauth20').Strategy;
const LocalStrategy = require('passport-local').Strategy;
const bcrypt = require('bcrypt');
const prisma = require('./prisma');

const UNUSED_HASH = bcrypt.hashSync('no account', 10);

passport.use(
  new GoogleStrategy(
    {
      clientID: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      callbackURL: process.env.GOOGLE_CALLBACK_URL,
    },
    async (accessToken, refreshToken, profile, done) => {
      try {
        let user = await prisma.user.findUnique({
          where: { googleId: profile.id },
        });
        const email = profile.emails[0].value.toLowerCase();

        if (!user) {
          const existingEmail = await prisma.user.findUnique({
            where: { email },
          });

          if (existingEmail) {
            return done(null, false, {
              message:
                'This email is registered with a password. Please log in with your password.',
            });
          }

          user = await prisma.user.create({
            data: {
              email,
              name: profile.displayName,
              googleId: profile.id,
              authProvider: 'google',
            },
          });
        }

        return done(null, user);
      } catch (err) {
        return done(err);
      }
    }
  )
);

passport.use(
  new LocalStrategy(
    {
      usernameField: 'email',
    },
    async (email, password, done) => {
      try {
        const user = await prisma.user.findUnique({
          where: { email: email.trim().toLowerCase() },
        });

        // The same message every time, so nobody can test which emails have
        // an account. The hash check also runs every time, to take as long.
        const match = await bcrypt.compare(
          password,
          user?.passwordHash || UNUSED_HASH
        );
        if (!user?.passwordHash || !match) {
          return done(null, false, {
            message:
              'Wrong email or password. If you signed up with Google, use Continue with Google.',
          });
        }

        return done(null, user);
      } catch (err) {
        return done(err);
      }
    }
  )
);

module.exports = passport;
