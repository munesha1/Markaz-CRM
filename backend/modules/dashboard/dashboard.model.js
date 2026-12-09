
const pool = require("../../config/database");

// GET DASHBOARD SUMMARY FOR LOGGED-IN COMPANY
const getDashboardSummary = async (companyId) => {
  const companiesResult = await pool.query(
    `SELECT COUNT(*) AS count FROM companies WHERE id = $1`,
    [companyId]
  );

  const employeesResult = await pool.query(
    `SELECT COUNT(*) AS count FROM employees WHERE company_id = $1`,
    [companyId]
  );

  const customersResult = await pool.query(
    `SELECT COUNT(*) AS count FROM customers WHERE company_id = $1`,
    [companyId]
  );

  const productsResult = await pool.query(
    `SELECT COUNT(*) AS count FROM products WHERE company_id = $1`,
    [companyId]
  );

  const ordersResult = await pool.query(
    `SELECT COUNT(*) AS count FROM orders WHERE company_id = $1`,
    [companyId]
  );

  const invoicesResult = await pool.query(
    `SELECT COUNT(*) AS count FROM invoices WHERE company_id = $1`,
    [companyId]
  );

  const calendarResult = await pool.query(
    `SELECT COUNT(*) AS count FROM calendar_events WHERE company_id = $1`,
    [companyId]
  );

  const tasksResult = await pool.query(
    `SELECT COUNT(*) AS count FROM tasks WHERE company_id = $1`,
    [companyId]
  );

  // GET LATEST 5 CUSTOMERS
  const recentCustomersResult = await pool.query(
    `SELECT id, first_name, last_name, email, created_at
     FROM customers
     WHERE company_id = $1
     ORDER BY created_at DESC
     LIMIT 5`,
    [companyId]
  );

  return {
    companies: Number(companiesResult.rows[0].count),
    employees: Number(employeesResult.rows[0].count),
    customers: Number(customersResult.rows[0].count),
    products: Number(productsResult.rows[0].count),
    orders: Number(ordersResult.rows[0].count),
    invoices: Number(invoicesResult.rows[0].count),
    calendarEvents: Number(calendarResult.rows[0].count),
    tasks: Number(tasksResult.rows[0].count),
    recentCustomers: recentCustomersResult.rows,
  };
};

// GET PLATFORM SUMMARY FOR SUPER ADMIN (NO TENANT DATA MIXING)
const getPlatformDashboardSummary = async () => {
  const companiesResult = await pool.query(
    `SELECT COUNT(*) AS count FROM companies`
  );

  return {
    companies: Number(companiesResult.rows[0].count),
    employees: 0,
    customers: 0,
    products: 0,
    orders: 0,
    invoices: 0,
    calendarEvents: 0,
    tasks: 0,
    recentCustomers: [],
  };
};

module.exports = {
  getDashboardSummary,
  getPlatformDashboardSummary,
};
