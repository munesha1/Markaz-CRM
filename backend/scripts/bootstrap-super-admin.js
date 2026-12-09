require("dotenv").config({
  path: require("path").resolve(__dirname, "../.env"),
});

const readline = require("readline");
const bcrypt = require("bcryptjs");
const pool = require("../config/database");

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const promptText = (question) =>
  new Promise((resolve) => {
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
    });
    rl.question(question, (answer) => {
      rl.close();
      resolve(answer.trim());
    });
  });

const promptHidden = (question) =>
  new Promise((resolve) => {
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
    });

    const originalWrite = rl._writeToOutput;
    rl._writeToOutput = function writeMasked(stringToWrite) {
      if (stringToWrite.includes(question)) {
        rl.output.write(question);
      } else if (stringToWrite === "\r\n" || stringToWrite === "\n") {
        rl.output.write(stringToWrite);
      } else {
        rl.output.write("*");
      }
    };

    rl.question(question, (answer) => {
      rl._writeToOutput = originalWrite;
      rl.close();
      process.stdout.write("\n");
      resolve(answer);
    });
  });

const resolveConfig = async () => {
  const isInteractive = Boolean(process.stdin.isTTY && process.stdout.isTTY);

  let name = (process.env.SUPER_ADMIN_NAME || "").trim();
  let email = (process.env.SUPER_ADMIN_EMAIL || "").trim();
  let password = process.env.SUPER_ADMIN_PASSWORD || "";
  let companyIdRaw = (process.env.SUPER_ADMIN_COMPANY_ID || "").trim();
  let companyName = (process.env.SUPER_ADMIN_COMPANY_NAME || "").trim();
  let companyEmail = (process.env.SUPER_ADMIN_COMPANY_EMAIL || "").trim();

  if (isInteractive) {
    if (!name) name = await promptText("Super Admin Name: ");
    if (!email) email = await promptText("Super Admin Email: ");
    if (!password) password = await promptHidden("Super Admin Password (min 8 chars): ");
    if (!companyIdRaw && (!companyName || !companyEmail)) {
      companyIdRaw = await promptText(
        "Existing Company ID (leave blank to create a new company): "
      );
      if (!companyIdRaw) {
        if (!companyName) companyName = await promptText("Company Name: ");
        if (!companyEmail) companyEmail = await promptText("Company Email: ");
      }
    }
  }

  if (!name || !email || !password) {
    throw new Error(
      "Missing required environment variables: SUPER_ADMIN_NAME, SUPER_ADMIN_EMAIL, SUPER_ADMIN_PASSWORD"
    );
  }

  if (name.length > 100) {
    throw new Error("SUPER_ADMIN_NAME must be 100 characters or fewer");
  }

  if (!EMAIL_REGEX.test(email) || email.length > 150) {
    throw new Error("SUPER_ADMIN_EMAIL must be a valid email (<= 150 chars)");
  }

  if (password.length < 8) {
    throw new Error("SUPER_ADMIN_PASSWORD must be at least 8 characters long");
  }

  let companyId = null;
  if (companyIdRaw) {
    const parsedId = Number(companyIdRaw);
    if (!Number.isInteger(parsedId) || parsedId < 1) {
      throw new Error("SUPER_ADMIN_COMPANY_ID must be a valid positive integer");
    }
    companyId = parsedId;
  } else {
    if (!companyName || !companyEmail) {
      throw new Error(
        "Provide SUPER_ADMIN_COMPANY_ID or both SUPER_ADMIN_COMPANY_NAME and SUPER_ADMIN_COMPANY_EMAIL"
      );
    }
    if (companyName.length > 100) {
      throw new Error("SUPER_ADMIN_COMPANY_NAME must be 100 characters or fewer");
    }
    if (!EMAIL_REGEX.test(companyEmail) || companyEmail.length > 150) {
      throw new Error(
        "SUPER_ADMIN_COMPANY_EMAIL must be a valid email (<= 150 chars)"
      );
    }
  }

  return {
    name,
    email,
    password,
    companyId,
    companyName,
    companyEmail,
  };
};

const bootstrapSuperAdmin = async () => {
  const client = await pool.connect();

  try {
    const existingSuperAdmin = await client.query(
      "SELECT id FROM users WHERE role = 'Super Admin' LIMIT 1"
    );

    if (existingSuperAdmin.rows.length > 0) {
      console.log("Super Admin account already exists. One-time bootstrap aborted.");
      return;
    }

    const config = await resolveConfig();
    const passwordHash = await bcrypt.hash(config.password, 10);

    await client.query("BEGIN");

    let targetCompanyId = config.companyId;
    if (targetCompanyId) {
      const companyCheck = await client.query(
        "SELECT id FROM companies WHERE id = $1",
        [targetCompanyId]
      );
      if (companyCheck.rows.length === 0) {
        throw new Error(`Company with id ${targetCompanyId} does not exist`);
      }
    } else {
      const companyInsert = await client.query(
        "INSERT INTO companies (name, email) VALUES ($1, $2) RETURNING id",
        [config.companyName, config.companyEmail]
      );
      targetCompanyId = companyInsert.rows[0].id;
    }

    const userInsert = await client.query(
      `INSERT INTO users
      (
        company_id,
        employee_id,
        name,
        email,
        password_hash,
        role,
        status
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING id, company_id, name, email, role, status, created_at`,
      [
        targetCompanyId,
        null,
        config.name,
        config.email,
        passwordHash,
        "Super Admin",
        "Active",
      ]
    );

    await client.query("COMMIT");

    console.log("Super Admin bootstrapped successfully:", {
      id: userInsert.rows[0].id,
      companyId: userInsert.rows[0].company_id,
      role: userInsert.rows[0].role,
      status: userInsert.rows[0].status,
    });
  } catch (error) {
    try {
      await client.query("ROLLBACK");
    } catch {
      // Ignore rollback errors if no transaction was active
    }
    console.error("SUPER ADMIN BOOTSTRAP ERROR:", error.message);
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
};

bootstrapSuperAdmin();
