const pool = require("../../config/database");

// CREATE EMPLOYEE
const createEmployee = async (
  firstName,
  lastName,
  email,
  phone,
  jobTitle,
  department,
  joiningDate,
  status,
  profileImage,
  companyId
) => {
  const result = await pool.query(
    `INSERT INTO employees
    (
      first_name,
      last_name,
      email,
      phone,
      job_title,
      department,
      joining_date,
      status,
      profile_image,
      company_id
    )
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
    RETURNING *`,
    [
      firstName,
      lastName,
      email,
      phone,
      jobTitle,
      department,
      joiningDate,
      status,
      profileImage,
      companyId,
    ]
  );

  return result.rows[0];
};

// GET ALL EMPLOYEES OF COMPANY
const getEmployees = async (companyId) => {
  const result = await pool.query(
    `SELECT *
     FROM employees
     WHERE company_id = $1
     ORDER BY id ASC`,
    [companyId]
  );

  return result.rows;
};

// GET ONE EMPLOYEE OF COMPANY
const getEmployeeById = async (id, companyId) => {
  const result = await pool.query(
    `SELECT *
     FROM employees
     WHERE id = $1
       AND company_id = $2`,
    [id, companyId]
  );

  return result.rows[0];
};

// UPDATE EMPLOYEE OF COMPANY
const updateEmployee = async (
  id,
  firstName,
  lastName,
  email,
  phone,
  jobTitle,
  department,
  joiningDate,
  status,
  profileImage,
  companyId
) => {
  const result = await pool.query(
    `UPDATE employees
     SET first_name = $1,
         last_name = $2,
         email = $3,
         phone = $4,
         job_title = $5,
         department = $6,
         joining_date = $7,
         status = $8,
         profile_image = $9
     WHERE id = $10
       AND company_id = $11
     RETURNING *`,
    [
      firstName,
      lastName,
      email,
      phone,
      jobTitle,
      department,
      joiningDate,
      status,
      profileImage,
      id,
      companyId,
    ]
  );

  return result.rows[0];
};

// DELETE EMPLOYEE OF COMPANY
const deleteEmployee = async (id, companyId) => {
  const result = await pool.query(
    `DELETE FROM employees
     WHERE id = $1
       AND company_id = $2
     RETURNING *`,
    [id, companyId]
  );

  return result.rows[0];
};

module.exports = {
  createEmployee,
  getEmployees,
  getEmployeeById,
  updateEmployee,
  deleteEmployee,
};