const crypto = require("crypto");
const pool = require("../../config/database");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { JWT_ALGORITHM, getJwtSecret } = require("../../config/jwt");

getJwtSecret();

// Precomputed per-process dummy hash so missing-email logins execute constant-cost bcrypt work
const DUMMY_PASSWORD_HASH = bcrypt.hashSync(
  crypto.randomBytes(32).toString("hex"),
  10
);

const normalizeEmail = (email) => String(email || "").trim().toLowerCase();

// REGISTER USER
const registerUser = async (
  companyId,
  employeeId,
  name,
  email,
  password,
  role,
  status
) => {
  if (employeeId !== null && employeeId !== undefined) {
    const employeeResult = await pool.query(
      `SELECT id, status
       FROM employees
       WHERE id = $1
         AND company_id = $2`,
      [employeeId, companyId]
    );

    if (employeeResult.rows.length === 0) {
      const error = new Error("Employee does not belong to this company");
      error.statusCode = 400;
      throw error;
    }

    if (employeeResult.rows[0].status !== "Active") {
      const error = new Error("Cannot link user account to an inactive employee");
      error.statusCode = 400;
      throw error;
    }
  }

  const normalizedEmail = normalizeEmail(email);

  const duplicateCheck = await pool.query(
    `SELECT id
     FROM users
     WHERE LOWER(email) = LOWER($1)
     LIMIT 1`,
    [normalizedEmail]
  );

  if (duplicateCheck.rows.length > 0) {
    const error = new Error("A user with this email already exists");
    error.statusCode = 409;
    throw error;
  }

  const passwordHash = await bcrypt.hash(password, 10);

  const result = await pool.query(
    `INSERT INTO users
    (
      company_id,
      employee_id,
      name,
      email,
      password_hash,
      role,
      status
    )
    VALUES ($1, $2, $3, $4, $5, $6, $7)
    RETURNING id, company_id, employee_id, name, email, role, status, created_at`,
    [
      companyId,
      employeeId ?? null,
      name,
      normalizedEmail,
      passwordHash,
      role || "Employee",
      status || "Active",
    ]
  );

  return result.rows[0];
};

// LOGIN USER
const loginUser = async (email, password) => {
  const normalizedEmail = normalizeEmail(email);

  const result = await pool.query(
    `SELECT *
     FROM users
     WHERE LOWER(email) = LOWER($1)
     LIMIT 1`,
    [normalizedEmail]
  );

  const user = result.rows[0];

  if (!user) {
    await bcrypt.compare(password, DUMMY_PASSWORD_HASH);
    return null;
  }

  const passwordMatch = await bcrypt.compare(
    password,
    user.password_hash
  );

  if (!passwordMatch) {
    return null;
  }

  if (user.status !== "Active") {
    const error = new Error("Account is inactive. Please contact your administrator.");
    error.statusCode = 403;
    throw error;
  }

  const token = jwt.sign(
    {
      userId: user.id,
      companyId: user.company_id,
      role: user.role,
      tokenVersion: user.token_version,
    },
    getJwtSecret(),
    {
      algorithm: JWT_ALGORITHM,
      expiresIn: "1d",
    }
  );

  return {
    token,
    user: {
      id: user.id,
      companyId: user.company_id,
      employeeId: user.employee_id,
      name: user.name,
      email: user.email,
      role: user.role,
      status: user.status,
    },
  };
};

// CHANGE PASSWORD (SELF-SERVICE, ATOMIC WITH TOKEN REVOCATION)
const changePassword = async (userId, currentPassword, newPassword) => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const userResult = await client.query(
      `SELECT id, password_hash, status
       FROM users
       WHERE id = $1
       FOR UPDATE`,
      [userId]
    );

    const user = userResult.rows[0];
    if (!user) {
      const error = new Error("User account no longer exists");
      error.statusCode = 401;
      throw error;
    }

    if (user.status !== "Active") {
      const error = new Error("Account is inactive. Please contact your administrator.");
      error.statusCode = 403;
      throw error;
    }

    const currentMatches = await bcrypt.compare(
      currentPassword,
      user.password_hash
    );

    if (!currentMatches) {
      const error = new Error("Current password is incorrect");
      error.statusCode = 401;
      throw error;
    }

    const isSameAsExisting = await bcrypt.compare(
      newPassword,
      user.password_hash
    );

    if (isSameAsExisting) {
      const error = new Error("New password must be different from current password");
      error.statusCode = 400;
      throw error;
    }

    const newPasswordHash = await bcrypt.hash(newPassword, 10);

    await client.query(
      `UPDATE users
       SET password_hash = $1,
           token_version = token_version + 1
       WHERE id = $2`,
      [newPasswordHash, userId]
    );

    await client.query("COMMIT");
  } catch (error) {
    try {
      await client.query("ROLLBACK");
    } catch {
      // Ignore rollback errors if no transaction is active
    }
    throw error;
  } finally {
    client.release();
  }
};

const getUsers = async (companyId) => {
  const result = await pool.query(
    `SELECT
       id,
       company_id,
       employee_id,
       name,
       email,
       role,
       status,
       created_at
     FROM users
     WHERE company_id = $1
     ORDER BY id ASC`,
    [companyId]
  );

  return result.rows;
};

module.exports = {
  normalizeEmail,
  registerUser,
  loginUser,
  changePassword,
  getUsers,
};