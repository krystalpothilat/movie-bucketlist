// Browsers send Origin without a trailing slash, so CORS needs an exact match.
const CLIENT_URL = (
  process.env.CLIENT_URL || 'https://movie-bucketlist.vercel.app'
).replace(/\/+$/, '');

module.exports = CLIENT_URL;
