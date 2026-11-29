const pool = require("./config/database");

pool.query("SELECT NOW()", (error, result) => {
  if (error) {
    console.error("Database connection failed:", error);
  } else {
    console.log("Database connected successfully!");
    console.log("Current time:", result.rows[0].now);
  }

  pool.end();
});