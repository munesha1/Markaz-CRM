const DEFAULT_DEV_ORIGINS = ["http://localhost:5173"];
const LOCALHOST_ORIGIN_REGEX = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i;

const normalizeOrigin = (origin) =>
  String(origin || "")
    .trim()
    .replace(/\/+$/, "");

const isDevelopmentEnv = () => {
  const nodeEnv = (process.env.NODE_ENV || "").trim().toLowerCase();
  return !nodeEnv || nodeEnv === "development";
};

const isLocalhostOrigin = (origin) =>
  LOCALHOST_ORIGIN_REGEX.test(normalizeOrigin(origin));

/**
 * Build the active CORS origin allowlist from CORS_ORIGINS, permitting localhost only in development.
 */
const getAllowedOrigins = () => {
  const isDev = isDevelopmentEnv();
  const rawOrigins = (process.env.CORS_ORIGINS || "")
    .split(",")
    .map(normalizeOrigin)
    .filter(Boolean);

  if (rawOrigins.length === 0) {
    return isDev ? [...DEFAULT_DEV_ORIGINS] : [];
  }

  if (isDev) {
    return Array.from(new Set(rawOrigins));
  }

  return Array.from(
    new Set(rawOrigins.filter((origin) => !isLocalhostOrigin(origin)))
  );
};

/**
 * Create CORS middleware options enforcing the environment-driven origin allowlist.
 */
const createCorsOptions = () => ({
  origin(origin, callback) {
    if (!origin) {
      return callback(null, true);
    }

    const normalized = normalizeOrigin(origin);
    const allowedOrigins = getAllowedOrigins();

    if (allowedOrigins.includes(normalized)) {
      return callback(null, true);
    }

    return callback(null, false);
  },
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
  exposedHeaders: ["Content-Disposition"],
  maxAge: 86400,
});

module.exports = {
  DEFAULT_DEV_ORIGINS,
  isDevelopmentEnv,
  isLocalhostOrigin,
  getAllowedOrigins,
  createCorsOptions,
};
