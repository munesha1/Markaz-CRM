require("dotenv").config({
  path: require("path").resolve(__dirname, "../.env"),
  quiet: true,
});

const fs = require("fs");
const path = require("path");
const pool = require("../config/database");

/**
 * Create all CRM tables in the configured PostgreSQL database (idempotent).
 */
const initDb = async () => {
  const schemaSql = fs.readFileSync(
    path.resolve(__dirname, "../db/schema.sql"),
    "utf8"
  );

  try {
    await pool.query(schemaSql);
    const tables = await pool.query(
      `SELECT table_name
       FROM information_schema.tables
       WHERE table_schema = 'public'
       ORDER BY table_name`
    );
    console.log(
      "Schema ready. Tables:",
      tables.rows.map((row) => row.table_name).join(", ")
    );
  } catch (error) {
    console.error("DB INIT ERROR:", error.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
};

initDb();
