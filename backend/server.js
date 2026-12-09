require("dotenv").config();

const { getJwtSecret } = require("./config/jwt");

try {
  getJwtSecret();
} catch (error) {
  console.error("FATAL STARTUP ERROR:", error.message);
  process.exit(1);
}

const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const { createCorsOptions } = require("./config/cors");

const companyRoutes = require("./modules/companies/company.routes");
const employeeRoutes = require("./modules/employees/employee.routes");
const customerRoutes = require("./modules/customers/customer.routes");
const productRoutes = require("./modules/products/product.routes");
const orderRoutes = require("./modules/orders/order.routes");
const invoiceRoutes = require("./modules/invoices/invoice.routes");
const calendarRoutes = require("./modules/calendar/calendar.routes");
const taskRoutes = require("./modules/tasks/task.routes");
const dashboardRoutes = require("./modules/dashboard/dashboard.routes");
const userRoutes = require("./modules/users/user.routes");
const fileRoutes = require("./modules/files/file.routes");

const app = express();

const PORT = process.env.PORT || 3001;

if (process.env.TRUST_PROXY) {
  const hops = Number(process.env.TRUST_PROXY);
  if (Number.isInteger(hops) && hops > 0) {
    app.set("trust proxy", hops);
  }
}

app.use(helmet());
app.use(cors(createCorsOptions()));
app.use(express.json());

app.get("/", (req, res) => {
  res.send("CRM SaaS Backend is running!");
});

app.get("/health", async (req, res) => {
  try {
    const pool = require("./config/database");
    await pool.query("SELECT 1");

    res.status(200).json({
      status: "OK",
      database: "Connected",
    });
  } catch (error) {
    res.status(500).json({
      status: "ERROR",
      database: "Disconnected",
    });
  }
});

app.use("/companies", companyRoutes);
app.use("/employees", employeeRoutes);
app.use("/customers", customerRoutes);
app.use("/products", productRoutes);
app.use("/orders", orderRoutes);
app.use("/invoices", invoiceRoutes);
app.use("/calendar", calendarRoutes);
app.use("/tasks", taskRoutes);
app.use("/dashboard", dashboardRoutes);
app.use("/users", userRoutes);
app.use("/files", fileRoutes);

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

module.exports = app;