require("dotenv").config();

const { getJwtSecret } = require("./config/jwt");

try {
  getJwtSecret();
} catch (error) {
  console.error("FATAL STARTUP ERROR:", error.message);
  process.exit(1);
}

const fs = require("fs");
const path = require("path");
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

app.use(
  helmet({
    contentSecurityPolicy: {
      // The site may be served over plain HTTP from the EC2 public IP; don't force https sub-requests.
      directives: { upgradeInsecureRequests: null },
    },
  })
);
app.use(cors(createCorsOptions()));
app.use(express.json());

// One JSON line per request -> shipped to CloudWatch Logs by the CloudWatch agent.
// A CloudWatch metric filter on { $.type = "access" && $.status >= 500 } drives the 5xx alarm.
app.use((req, res, next) => {
  const startedAt = process.hrtime.bigint();
  res.on("finish", () => {
    console.log(
      JSON.stringify({
        type: "access",
        time: new Date().toISOString(),
        method: req.method,
        path: req.originalUrl.split("?")[0],
        status: res.statusCode,
        ms: Number(process.hrtime.bigint() - startedAt) / 1e6,
        ip: req.ip,
      })
    );
  });
  next();
});


const api = express.Router();

api.get("/health", async (req, res) => {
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

api.use("/companies", companyRoutes);
api.use("/employees", employeeRoutes);
api.use("/customers", customerRoutes);
api.use("/products", productRoutes);
api.use("/orders", orderRoutes);
api.use("/invoices", invoiceRoutes);
api.use("/calendar", calendarRoutes);
api.use("/tasks", taskRoutes);
api.use("/dashboard", dashboardRoutes);
api.use("/users", userRoutes);
api.use("/files", fileRoutes);

// In the cloud, CloudFront forwards https://<site>/api/* to EC2, so routes live under /api.
// They are also kept at the root so local development keeps working unchanged.
app.use("/api", api);

// Production: if the React build exists, this server also hosts the website
// (one EC2 instance serves both the site and the /api routes).
const frontendDist = path.resolve(__dirname, "../frontend/dist");
const serveFrontend =
  process.env.NODE_ENV === "production" &&
  fs.existsSync(path.join(frontendDist, "index.html"));

if (serveFrontend) {
  app.use(express.static(frontendDist, { index: false, maxAge: "1h" }));
  // React Router deep links (/dashboard, /customers, ...) -> index.html
  app.use((req, res, next) => {
    if (req.method !== "GET" || req.path.startsWith("/api")) {
      return next();
    }
    return res.sendFile(path.join(frontendDist, "index.html"));
  });
} else {
  app.get("/", (req, res) => {
    res.send("CRM SaaS Backend is running!");
  });
  // Local development: API also available without the /api prefix
  app.use("/", api);
}

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

module.exports = app;