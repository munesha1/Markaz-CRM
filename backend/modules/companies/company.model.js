const pool = require("../../config/database");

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

module.exports = {
  createCompany,
  getCompanies,
  getCompanyById,
  updateCompany,
  deleteCompany,
};