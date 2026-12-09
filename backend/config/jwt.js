const JWT_ALGORITHM = "HS256";
const MIN_JWT_SECRET_LENGTH = 32;
const ALLOWED_JWT_ROLES = new Set([
  "Super Admin",
  "Admin",
  "Manager",
  "Employee",
]);

/**
 * Resolve and validate JWT_SECRET strength from environment configuration.
 */
const getJwtSecret = () => {
  const rawSecret = process.env.JWT_SECRET;
  const secret = typeof rawSecret === "string" ? rawSecret.trim() : "";

  if (!secret) {
    throw new Error("JWT_SECRET environment variable is required");
  }

  if (secret.length < MIN_JWT_SECRET_LENGTH) {
    throw new Error(
      `JWT_SECRET must be at least ${MIN_JWT_SECRET_LENGTH} characters long`
    );
  }

  return secret;
};

/**
 * Validate required identity, tenant, role, and expiration claims on a decoded JWT payload.
 */
const validateJwtClaims = (decoded) => {
  if (!decoded || typeof decoded !== "object" || Array.isArray(decoded)) {
    return false;
  }

  if (!Number.isInteger(decoded.userId) || decoded.userId < 1) {
    return false;
  }

  if (!Number.isInteger(decoded.companyId) || decoded.companyId < 1) {
    return false;
  }

  if (typeof decoded.role !== "string" || !ALLOWED_JWT_ROLES.has(decoded.role)) {
    return false;
  }

  if (!Number.isInteger(decoded.tokenVersion) || decoded.tokenVersion < 1) {
    return false;
  }

  if (typeof decoded.exp !== "number" || !Number.isFinite(decoded.exp)) {
    return false;
  }

  return true;
};

module.exports = {
  JWT_ALGORITHM,
  MIN_JWT_SECRET_LENGTH,
  ALLOWED_JWT_ROLES,
  getJwtSecret,
  validateJwtClaims,
};
