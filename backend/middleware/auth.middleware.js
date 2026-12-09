const jwt = require("jsonwebtoken");
const pool = require("../config/database");
const {
  JWT_ALGORITHM,
  getJwtSecret,
  validateJwtClaims,
} = require("../config/jwt");

// Fail fast if loaded without a valid JWT_SECRET
getJwtSecret();

const BEARER_TOKEN_REGEX = /^Bearer (\S+)$/;

const authMiddleware = async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (typeof authHeader !== "string" || !authHeader.trim()) {
    return res.status(401).json({
      message: "Authorization token is required",
    });
  }

  const match = BEARER_TOKEN_REGEX.exec(authHeader.trim());
  if (!match) {
    return res.status(401).json({
      message: "Invalid authorization format",
    });
  }

  let decoded;
  try {
    decoded = jwt.verify(match[1], getJwtSecret(), {
      algorithms: [JWT_ALGORITHM],
    });
  } catch (error) {
    return res.status(401).json({
      message: "Invalid or expired token",
    });
  }

  if (!validateJwtClaims(decoded)) {
    return res.status(401).json({
      message: "Invalid token claims",
    });
  }

  let dbUser;
  try {
    const result = await pool.query(
      `SELECT id, company_id, role, status, token_version
       FROM users
       WHERE id = $1`,
      [decoded.userId]
    );
    dbUser = result.rows[0];
  } catch (dbError) {
    console.error("AUTH MIDDLEWARE DB ERROR:", dbError);
    return res.status(500).json({
      message: "Authentication verification failed",
    });
  }

  if (!dbUser) {
    return res.status(401).json({
      message: "User account no longer exists",
    });
  }

  if (dbUser.status !== "Active") {
    return res.status(403).json({
      message: "Account is inactive. Please contact your administrator.",
    });
  }

  if (
    Number(dbUser.company_id) !== Number(decoded.companyId) ||
    dbUser.role !== decoded.role
  ) {
    return res.status(401).json({
      message: "Token claims are no longer valid",
    });
  }

  if (Number(dbUser.token_version) !== Number(decoded.tokenVersion)) {
    return res.status(401).json({
      message: "Token has been revoked",
    });
  }

  req.user = {
    userId: dbUser.id,
    companyId: dbUser.company_id,
    role: dbUser.role,
    tokenVersion: dbUser.token_version,
    iat: decoded.iat,
    exp: decoded.exp,
  };

  return next();
};

module.exports = authMiddleware;