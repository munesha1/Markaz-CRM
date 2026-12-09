const pool = require("../../config/database");

const verifyEventParticipants = async (companyId, employeeId, customerId) => {
  const employeeResult = await pool.query(
    `SELECT id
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

  const customerResult = await pool.query(
    `SELECT id
     FROM customers
     WHERE id = $1
       AND company_id = $2`,
    [customerId, companyId]
  );

  if (customerResult.rows.length === 0) {
    const error = new Error("Customer does not belong to this company");
    error.statusCode = 400;
    throw error;
  }
};

// CREATE CALENDAR EVENT
const createCalendarEvent = async (
  companyId,
  employeeId,
  customerId,
  title,
  description,
  startTime,
  endTime,
  eventType,
  status
) => {
  await verifyEventParticipants(companyId, employeeId, customerId);

  const result = await pool.query(
    `INSERT INTO calendar_events
    (
      company_id,
      employee_id,
      customer_id,
      title,
      description,
      start_time,
      end_time,
      event_type,
      status
    )
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
    RETURNING *`,
    [
      companyId,
      employeeId,
      customerId,
      title,
      description,
      startTime,
      endTime,
      eventType,
      status,
    ]
  );

  return result.rows[0];
};

// GET ALL EVENTS OF COMPANY
const getCalendarEvents = async (companyId) => {
  const result = await pool.query(
    `SELECT *
     FROM calendar_events
     WHERE company_id = $1
     ORDER BY id ASC`,
    [companyId]
  );

  return result.rows;
};

// GET ONE EVENT OF COMPANY
const getCalendarEventById = async (id, companyId) => {
  const result = await pool.query(
    `SELECT *
     FROM calendar_events
     WHERE id = $1
       AND company_id = $2`,
    [id, companyId]
  );

  return result.rows[0];
};

// UPDATE EVENT OF COMPANY
const updateCalendarEvent = async (
  id,
  companyId,
  employeeId,
  customerId,
  title,
  description,
  startTime,
  endTime,
  eventType,
  status
) => {
  await verifyEventParticipants(companyId, employeeId, customerId);

  const result = await pool.query(
    `UPDATE calendar_events
     SET employee_id = $1,
         customer_id = $2,
         title = $3,
         description = $4,
         start_time = $5,
         end_time = $6,
         event_type = $7,
         status = $8
     WHERE id = $9
       AND company_id = $10
     RETURNING *`,
    [
      employeeId,
      customerId,
      title,
      description,
      startTime,
      endTime,
      eventType,
      status,
      id,
      companyId,
    ]
  );

  return result.rows[0];
};

// DELETE EVENT OF COMPANY
const deleteCalendarEvent = async (id, companyId) => {
  const result = await pool.query(
    `DELETE FROM calendar_events
     WHERE id = $1
       AND company_id = $2
     RETURNING *`,
    [id, companyId]
  );

  return result.rows[0];
};

module.exports = {
  createCalendarEvent,
  getCalendarEvents,
  getCalendarEventById,
  updateCalendarEvent,
  deleteCalendarEvent,
};