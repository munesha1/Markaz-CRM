const pool = require("../../config/database");
const bcrypt = require("bcryptjs");

const normalizeEmail = (email) => String(email || "").trim().toLowerCase();

/**
 * Create a new company and its initial Active Admin user atomically in one transaction.
 */
const registerCompanyWithAdmin = async ({
  companyName,
  companyEmail,
  adminName,
  adminEmail,
  password,
}) => {
  const normalizedCompanyEmail = normalizeEmail(companyEmail);
  const normalizedAdminEmail = normalizeEmail(adminEmail);
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const existingCompany = await client.query(
      `SELECT id
       FROM companies
       WHERE LOWER(email) = LOWER($1)
       LIMIT 1`,
      [normalizedCompanyEmail]
    );

    if (existingCompany.rows.length > 0) {
      const error = new Error("A company with this email already exists");
      error.statusCode = 409;
      throw error;
    }

    const existingUser = await client.query(
      `SELECT id
       FROM users
       WHERE LOWER(email) = LOWER($1)
       LIMIT 1`,
      [normalizedAdminEmail]
    );

    if (existingUser.rows.length > 0) {
      const error = new Error("A user with this email already exists");
      error.statusCode = 409;
      throw error;
    }

    const companyResult = await client.query(
      `INSERT INTO companies (name, email)
       VALUES ($1, $2)
       RETURNING id, name, email, created_at`,
      [String(companyName || "").trim(), normalizedCompanyEmail]
    );

    const company = companyResult.rows[0];
    const passwordHash = await bcrypt.hash(password, 10);

    const userResult = await client.query(
      `INSERT INTO users
      (
        company_id,
        employee_id,
        name,
        email,
        password_hash,
        role,
        status,
        token_version
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING id, company_id, employee_id, name, email, role, status, created_at`,
      [
        company.id,
        null,
        String(adminName || "").trim(),
        normalizedAdminEmail,
        passwordHash,
        "Admin",
        "Active",
        1,
      ]
    );

    await client.query("COMMIT");

    return {
      company,
      user: userResult.rows[0],
    };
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

const createCompany = async (name, email) => {
  const result = await pool.query(
    "INSERT INTO companies (name, email) VALUES ($1, $2) RETURNING *",
    [name, email]
  );

  return result.rows[0];
};

const getCompanies = async () => {
  const result = await pool.query(
    "SELECT * FROM companies ORDER BY id ASC"
  );

  return result.rows;
};
const getCompanyById = async (id) => {
  const result = await pool.query(
    "SELECT * FROM companies WHERE id = $1",
    [id]
  );

  return result.rows[0];
};
const updateCompany = async (id, name, email) => {
  const result = await pool.query(
    "UPDATE companies SET name = $1, email = $2 WHERE id = $3 RETURNING *",
    [name, email, id]
  );

  return result.rows[0];
};
const deleteCompany = async (id) => {
  const result = await pool.query(
    "DELETE FROM companies WHERE id = $1 RETURNING *",
    [id]
  );

  return result.rows[0];
};

const hasSuperAdminUser = async (companyId) => {
  const result = await pool.query(
    `SELECT 1
     FROM users
     WHERE company_id = $1
       AND role = 'Super Admin'
     LIMIT 1`,
    [companyId]
  );

  return result.rows.length > 0;
};

module.exports = {
  registerCompanyWithAdmin,
  createCompany,
  getCompanies,
  getCompanyById,
  updateCompany,
  deleteCompany,
  hasSuperAdminUser,
};