const pool = require("../../config/database");

// CREATE INVOICE
const createInvoice = async (
  companyId,
  customerId,
  orderId,
  invoiceNumber,
  invoiceDate,
  dueDate,
  status,
  totalAmount
) => {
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

  // CHECK ORDER BELONGS TO SAME COMPANY AND CUSTOMER
  const orderResult = await pool.query(
    `SELECT id, customer_id
     FROM orders
     WHERE id = $1
       AND company_id = $2`,
    [orderId, companyId]
  );

  if (orderResult.rows.length === 0) {
    const error = new Error(
      "Order does not belong to this company"
    );
    error.statusCode = 400;
    throw error;
  }

  if (Number(orderResult.rows[0].customer_id) !== Number(customerId)) {
    const error = new Error(
      "Order does not belong to the selected customer"
    );
    error.statusCode = 400;
    throw error;
  }

  // CREATE INVOICE
  const result = await pool.query(
    `INSERT INTO invoices
    (
      company_id,
      customer_id,
      order_id,
      invoice_number,
      invoice_date,
      due_date,
      status,
      total_amount
    )
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
    RETURNING *`,
    [
      companyId,
      customerId,
      orderId,
      invoiceNumber,
      invoiceDate,
      dueDate,
      status,
      totalAmount,
    ]
  );

  return result.rows[0];
};

// GET ALL INVOICES OF COMPANY
const getInvoices = async (companyId) => {
  const result = await pool.query(
    `SELECT *
     FROM invoices
     WHERE company_id = $1
     ORDER BY id ASC`,
    [companyId]
  );

  return result.rows;
};

// GET ONE INVOICE OF COMPANY
const getInvoiceById = async (id, companyId) => {
  const result = await pool.query(
    `SELECT *
     FROM invoices
     WHERE id = $1
       AND company_id = $2`,
    [id, companyId]
  );

  return result.rows[0];
};

// UPDATE INVOICE
const updateInvoice = async (
  id,
  companyId,
  customerId,
  orderId,
  invoiceNumber,
  invoiceDate,
  dueDate,
  status,
  totalAmount
) => {
  // CHECK INVOICE BELONGS TO SAME COMPANY
  const invoiceCheck = await pool.query(
    `SELECT id
     FROM invoices
     WHERE id = $1
       AND company_id = $2`,
    [id, companyId]
  );

  if (invoiceCheck.rows.length === 0) {
    return null;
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

  // CHECK ORDER BELONGS TO SAME COMPANY AND CUSTOMER
  const orderResult = await pool.query(
    `SELECT id, customer_id
     FROM orders
     WHERE id = $1
       AND company_id = $2`,
    [orderId, companyId]
  );

  if (orderResult.rows.length === 0) {
    const error = new Error(
      "Order does not belong to this company"
    );
    error.statusCode = 400;
    throw error;
  }

  if (Number(orderResult.rows[0].customer_id) !== Number(customerId)) {
    const error = new Error(
      "Order does not belong to the selected customer"
    );
    error.statusCode = 400;
    throw error;
  }

  // UPDATE INVOICE
  const result = await pool.query(
    `UPDATE invoices
     SET customer_id = $1,
         order_id = $2,
         invoice_number = $3,
         invoice_date = $4,
         due_date = $5,
         status = $6,
         total_amount = $7
     WHERE id = $8
       AND company_id = $9
     RETURNING *`,
    [
      customerId,
      orderId,
      invoiceNumber,
      invoiceDate,
      dueDate,
      status,
      totalAmount,
      id,
      companyId,
    ]
  );

  return result.rows[0];
};

// DELETE INVOICE
const deleteInvoice = async (id, companyId) => {
  const result = await pool.query(
    `DELETE FROM invoices
     WHERE id = $1
       AND company_id = $2
     RETURNING *`,
    [id, companyId]
  );

  return result.rows[0];
};

module.exports = {
  createInvoice,
  getInvoices,
  getInvoiceById,
  updateInvoice,
  deleteInvoice,
};