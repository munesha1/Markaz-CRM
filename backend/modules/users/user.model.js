const pool = require("../../config/database");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const JWT_SECRET = process.env.JWT_SECRET;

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
      employeeId,
      name,
      email,
      passwordHash,
      role,
      status,
    ]
  );

  return result.rows[0];
};

// LOGIN USER
const loginUser = async (email, password) => {
  const result = await pool.query(
    `SELECT *
     FROM users
     WHERE email = $1`,
    [email]
  );

  const user = result.rows[0];

  if (!user) {
    return null;
  }

  const passwordMatch = await bcrypt.compare(
    password,
    user.password_hash
  );

  if (!passwordMatch) {
    return null;
  }

  const token = jwt.sign(
    {
      userId: user.id,
      companyId: user.company_id,
      role: user.role,
    },
    JWT_SECRET,
    {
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
  registerUser,
  loginUser,
  getUsers,
};