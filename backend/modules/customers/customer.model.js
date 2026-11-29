const pool = require("../../config/database");

// CREATE CUSTOMER
const createCustomer = async (
  firstName,
  lastName,
  email,
  phone,
  companyId,
  assignedEmployeeId
) => {
  const result = await pool.query(
    `INSERT INTO customers
    (
      first_name,
      last_name,
      email,
      phone,
      company_id,
      assigned_employee_id
    )
    VALUES ($1, $2, $3, $4, $5, $6)
    RETURNING *`,
    [
      firstName,
      lastName,
      email,
      phone,
      companyId,
      assignedEmployeeId,
    ]
  );

  return result.rows[0];
};

// GET ALL CUSTOMERS OF COMPANY
const getCustomers = async (companyId) => {
  const result = await pool.query(
    `SELECT *
     FROM customers
     WHERE company_id = $1
     ORDER BY id ASC`,
    [companyId]
  );

  return result.rows;
};

// GET ONE CUSTOMER OF COMPANY
const getCustomerById = async (id, companyId) => {
  const result = await pool.query(
    `SELECT *
     FROM customers
     WHERE id = $1
       AND company_id = $2`,
    [id, companyId]
  );

  return result.rows[0];
};

// UPDATE CUSTOMER OF COMPANY
const updateCustomer = async (
  id,
  firstName,
  lastName,
  email,
  phone,
  companyId,
  assignedEmployeeId
) => {
  const result = await pool.query(
    `UPDATE customers
     SET first_name = $1,
         last_name = $2,
         email = $3,
         phone = $4,
         assigned_employee_id = $5
     WHERE id = $6
       AND company_id = $7
     RETURNING *`,
    [
      firstName,
      lastName,
      email,
      phone,
      assignedEmployeeId,
      id,
      companyId,
    ]
  );

  return result.rows[0];
};

// DELETE CUSTOMER OF COMPANY
const deleteCustomer = async (id, companyId) => {
  const result = await pool.query(
    `DELETE FROM customers
     WHERE id = $1
       AND company_id = $2
     RETURNING *`,
    [id, companyId]
  );

  return result.rows[0];
};

module.exports = {
  createCustomer,
  getCustomers,
  getCustomerById,
  updateCustomer,
  deleteCustomer,
};