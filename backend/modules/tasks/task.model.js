const pool = require("../../config/database");

// CREATE TASK
const createTask = async (
  companyId,
  assignedEmployeeId,
  customerId,
  title,
  description,
  dueDate,
  priority,
  status
) => {
  // CHECK EMPLOYEE BELONGS TO SAME COMPANY
  const employeeResult = await pool.query(
    `SELECT id
     FROM employees
     WHERE id = $1
       AND company_id = $2`,
    [assignedEmployeeId, companyId]
  );

  if (employeeResult.rows.length === 0) {
    const error = new Error(
      "Employee does not belong to this company"
    );
    error.statusCode = 400;
    throw error;
  }

  // CHECK CUSTOMER BELONGS TO SAME COMPANY
  const customerResult = await pool.query(
    `SELECT id
     FROM customers
     WHERE id = $1
       AND company_id = $2`,
    [customerId, companyId]
  );

  if (customerResult.rows.length === 0) {
    const error = new Error(
      "Customer does not belong to this company"
    );
    error.statusCode = 400;
    throw error;
  }

  // CREATE TASK
  const result = await pool.query(
    `INSERT INTO tasks
    (
      company_id,
      assigned_employee_id,
      customer_id,
      title,
      description,
      due_date,
      priority,
      status
    )
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
    RETURNING *`,
    [
      companyId,
      assignedEmployeeId,
      customerId,
      title,
      description,
      dueDate,
      priority,
      status,
    ]
  );

  return result.rows[0];
};

// GET ALL TASKS OF COMPANY
const getTasks = async (companyId) => {
  const result = await pool.query(
    `SELECT *
     FROM tasks
     WHERE company_id = $1
     ORDER BY id ASC`,
    [companyId]
  );

  return result.rows;
};

// GET ONE TASK OF COMPANY
const getTaskById = async (id, companyId) => {
  const result = await pool.query(
    `SELECT *
     FROM tasks
     WHERE id = $1
       AND company_id = $2`,
    [id, companyId]
  );

  return result.rows[0];
};

// UPDATE TASK
const updateTask = async (
  id,
  companyId,
  assignedEmployeeId,
  customerId,
  title,
  description,
  dueDate,
  priority,
  status
) => {
  // CHECK TASK BELONGS TO SAME COMPANY
  const taskCheck = await pool.query(
    `SELECT id
     FROM tasks
     WHERE id = $1
       AND company_id = $2`,
    [id, companyId]
  );

  if (taskCheck.rows.length === 0) {
    return null;
  }

  // CHECK EMPLOYEE BELONGS TO SAME COMPANY
  const employeeResult = await pool.query(
    `SELECT id
     FROM employees
     WHERE id = $1
       AND company_id = $2`,
    [assignedEmployeeId, companyId]
  );

  if (employeeResult.rows.length === 0) {
    const error = new Error(
      "Employee does not belong to this company"
    );
    error.statusCode = 400;
    throw error;
  }

  // CHECK CUSTOMER BELONGS TO SAME COMPANY
  const customerResult = await pool.query(
    `SELECT id
     FROM customers
     WHERE id = $1
       AND company_id = $2`,
    [customerId, companyId]
  );

  if (customerResult.rows.length === 0) {
    const error = new Error(
      "Customer does not belong to this company"
    );
    error.statusCode = 400;
    throw error;
  }

  // UPDATE TASK
  const result = await pool.query(
    `UPDATE tasks
     SET assigned_employee_id = $1,
         customer_id = $2,
         title = $3,
         description = $4,
         due_date = $5,
         priority = $6,
         status = $7
     WHERE id = $8
       AND company_id = $9
     RETURNING *`,
    [
      assignedEmployeeId,
      customerId,
      title,
      description,
      dueDate,
      priority,
      status,
      id,
      companyId,
    ]
  );

  return result.rows[0];
};

// DELETE TASK
const deleteTask = async (id, companyId) => {
  const result = await pool.query(
    `DELETE FROM tasks
     WHERE id = $1
       AND company_id = $2
     RETURNING *`,
    [id, companyId]
  );

  return result.rows[0];
};

module.exports = {
  createTask,
  getTasks,
  getTaskById,
  updateTask,
  deleteTask,
};