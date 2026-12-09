const rateLimit = require("express-rate-limit");

const DEFAULT_WINDOW_MS = 15 * 60 * 1000;

/**
 * Build a standardized JSON rate limiter for sensitive backend endpoints.
 */
const createRateLimiter = ({
  windowMs = DEFAULT_WINDOW_MS,
  limit,
  message,
  skipSuccessfulRequests = false,
}) =>
  rateLimit({
    windowMs,
    limit,
    standardHeaders: true,
    legacyHeaders: false,
    skipSuccessfulRequests,
    message: {
      message,
    },
  });

const loginRateLimiter = createRateLimiter({
  limit: 10,
  skipSuccessfulRequests: true,
  message: "Too many login attempts. Please try again later.",
});

const registerRateLimiter = createRateLimiter({
  limit: 20,
  message: "Too many user registration requests. Please try again later.",
});

const companyAdminRateLimiter = createRateLimiter({
  limit: 10,
  message: "Too many company admin creation requests. Please try again later.",
});

const fileUploadRateLimiter = createRateLimiter({
  limit: 30,
  message: "Too many file upload requests. Please try again later.",
});

const changePasswordRateLimiter = createRateLimiter({
  limit: 10,
  message: "Too many password change attempts. Please try again later.",
});

const companySignupRateLimiter = createRateLimiter({
  limit: 5,
  message: "Too many company registration attempts. Please try again later.",
});

module.exports = {
  createRateLimiter,
  loginRateLimiter,
  registerRateLimiter,
  companyAdminRateLimiter,
  fileUploadRateLimiter,
  changePasswordRateLimiter,
  companySignupRateLimiter,
};
