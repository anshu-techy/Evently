// Optional wrapper for express-rate-limit.
// Kept as a separate file so other modules can reuse it consistently.

const rateLimit = require('express-rate-limit');
const config = require('../config');

const apiLimiter = rateLimit({
  windowMs: config.rateLimitWindowMs,
  max: config.rateLimitMaxRequests,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many requests' },
});

module.exports = apiLimiter;

