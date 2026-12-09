require("dotenv").config({
  path: require("path").resolve(__dirname, "../.env"),
  quiet: true,
});

const fs = require("fs");
const path = require("path");
const pool = require("../config/database");

/**
 * Safely add token_version to public.users without modifying existing rows.
 */
const runMigration = async () => {
  const sqlPath = path.resolve(
    __dirname,
    "../migrations/add_users_token_version.sql"
  );
  const migrationSql = fs.readFileSync(sqlPath, "utf8");
  const client = await pool.connect();

  try {
    await client.query("BEGIN");
    await client.query(migrationSql);

    const colCheck = await client.query(`
      SELECT column_name, data_type, is_nullable, column_default
      FROM information_schema.columns
      WHERE table_schema = 'public'
        AND table_name = 'users'
        AND column_name = 'token_version'
    `);

    const countCheck = await client.query(`
      SELECT COUNT(*)::int AS total_users,
             COUNT(*) FILTER (WHERE token_version IS NOT NULL)::int AS populated_users
      FROM public.users
    `);

    await client.query("COMMIT");

    console.log(
      JSON.stringify(
        {
          migrated: true,
          column: colCheck.rows[0] || null,
          counts: countCheck.rows[0] || null,
        },
        null,
        2
      )
    );
  } catch (error) {
    try {
      await client.query("ROLLBACK");
    } catch {
      // Ignore rollback errors if no transaction is active
    }
    console.error("MIGRATION ERROR:", error.code || error.message);
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
};

runMigration();
