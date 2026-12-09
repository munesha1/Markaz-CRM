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
  companyId,
  actor = null
) => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const existingResult = await client.query(
      `SELECT id, status
       FROM employees
       WHERE id = $1
         AND company_id = $2
       FOR UPDATE`,
      [id, companyId]
    );

    if (existingResult.rows.length === 0) {
      await client.query("ROLLBACK");
      return null;
    }

    const prevStatus = existingResult.rows[0].status;
    const nextStatus =
      status !== undefined && status !== null && String(status).trim() !== ""
        ? String(status).trim()
        : prevStatus;

    const linkedUsersResult = await client.query(
      `SELECT id, role, status
       FROM users
       WHERE employee_id = $1
         AND company_id = $2
       FOR UPDATE`,
      [id, companyId]
    );

    const linkedUsers = linkedUsersResult.rows;
    const isStatusChanging = nextStatus !== prevStatus;
    const isDeactivating = nextStatus === "Inactive";

    if (
      (isStatusChanging || isDeactivating) &&
      actor?.role === "Manager" &&
      linkedUsers.some(
        (user) => user.role === "Admin" || user.role === "Super Admin"
      )
    ) {
      const error = new Error(
        "Managers cannot change the status of employees linked to Admin or Super Admin accounts"
      );
      error.statusCode = 403;
      throw error;
    }

    if (
      isDeactivating &&
      actor?.userId &&
      linkedUsers.some((user) => Number(user.id) === Number(actor.userId))
    ) {
      const error = new Error(
        "You cannot deactivate your own linked employee account"
      );
      error.statusCode = 400;
      throw error;
    }

    const updateResult = await client.query(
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
        nextStatus,
        profileImage,
        id,
        companyId,
      ]
    );

    // STRICT reactivation policy: only deactivate & revoke tokens when transitioning to Inactive;
    // changing back to Active (or Active -> Active edits) never automatically re-enables linked users.
    if (prevStatus !== "Inactive" && nextStatus === "Inactive") {
      await client.query(
        `UPDATE users
         SET status = 'Inactive',
             token_version = token_version + 1
         WHERE employee_id = $1
           AND company_id = $2`,
        [id, companyId]
      );
    }

    await client.query("COMMIT");
    return updateResult.rows[0];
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