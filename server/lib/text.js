// Request values can be any JSON type. Anything but text becomes ''.
const cleanText = (value) => (typeof value === 'string' ? value.trim() : '');

module.exports = { cleanText };
