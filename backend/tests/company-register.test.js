const test = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");
const bcrypt = require("bcryptjs");

require("dotenv").config({
  path: require("path").resolve(__dirname, "../.env"),
  quiet: true,
});

const pool = require("../config/database");
const app = require("../server");
const companyModel = require("../modules/companies/company.model");
const companyController = require("../modules/companies/company.controller");
const {
  registerCompanyValidation,
  validate,
} = require("../validators/company.validator");

const buildMockRes = () => ({
  statusCode: null,
  body: null,
  status(code) {
    this.statusCode = code;
    return this;
  },
  json(payload) {
    this.body = payload;
    return this;
  },
});

const runValidation = async (req) => {
  for (const chain of registerCompanyValidation) {
    await chain.run(req);
  }
  const res = buildMockRes();
  let passed = false;
  validate(req, res, () => {
    passed = true;
  });
  return { passed, res };
};

const httpRequest = (port, method, path, { headers = {}, body = null } = {}) =>
  new Promise((resolve, reject) => {
    const req = http.request(
      { host: "127.0.0.1", port, method, path, headers },
      (res) => {
        let data = "";
        res.on("data", (chunk) => (data += chunk));
        res.on("end", () => {
          let parsed = data;
          try {
            parsed = JSON.parse(data);
          } catch {
            // Keep raw body if non-JSON
          }
          resolve({ status: res.statusCode, body: parsed });
        });
      }
    );
    req.on("error", reject);
    if (body) req.write(body);
    req.end();
  });

const createSavepointClient = (realClient) => {
  let spId = 0;
  const stack = [];
  return {
    async query(sql, params) {
      const normalized = typeof sql === "string" ? sql.trim().toUpperCase() : "";
      if (normalized === "BEGIN") {
        const sp = `sp_creg_${++spId}`;
        stack.push(sp);
        return realClient.query(`SAVEPOINT ${sp}`);
      }
      if (normalized === "COMMIT") {
        const sp = stack.pop();
        return sp ? realClient.query(`RELEASE SAVEPOINT ${sp}`) : undefined;
      }
      if (normalized === "ROLLBACK") {
        const sp = stack.pop();
        return sp ? realClient.query(`ROLLBACK TO SAVEPOINT ${sp}`) : undefined;
      }
      return realClient.query(sql, params);
    },
    release() {},
  };
};

test.describe("POST /companies/register validation & transactional unit tests", () => {
  test("rejects weak passwords and missing company/admin fields while normalizing emails", async () => {
    const weakReq = {
      body: {
        companyName: "Acme Corp",
        companyEmail: "Info@Acme.COM",
        adminName: "Alice Admin",
        adminEmail: "Alice@Acme.COM",
        password: "Password1!",
      },
    };
    const weakRes = await runValidation(weakReq);
    assert.equal(weakRes.passed, false);
    assert.equal(weakRes.res.statusCode, 400);

    const blankReq = {
      body: {
        companyName: "   ",
        companyEmail: "not-an-email",
        adminName: "",
        adminEmail: "bad",
        password: "        ",
      },
    };
    const blankRes = await runValidation(blankReq);
    assert.equal(blankRes.passed, false);
    assert.equal(blankRes.res.statusCode, 400);

    const validReq = {
      body: {
        companyName: "  Acme Corp  ",
        companyEmail: "Contact@Acme.COM",
        adminName: "  Alice Admin  ",
        adminEmail: "Alice.Admin@Acme.COM",
        password: "Kx9#mQ2!vL7@pR4",
      },
    };
    const validRes = await runValidation(validReq);
    assert.equal(validRes.passed, true);
    assert.equal(validReq.body.companyEmail, "contact@acme.com");
    assert.equal(validReq.body.adminEmail, "alice.admin@acme.com");
  });

  test("registerCompanyWithAdmin creates company + Active Admin (token_version=1) atomically with bcrypt hash", async (t) => {
    const queries = [];
    let userInsertParams = null;

    const mockClient = {
      async query(sql, params) {
        queries.push({ sql: sql.trim(), params });
        if (sql.includes("FROM companies") || sql.includes("FROM users")) {
          return { rows: [] };
        }
        if (sql.includes("INSERT INTO companies")) {
          return {
            rows: [
              {
                id: 77,
                name: params[0],
                email: params[1],
                created_at: "2026-12-07T00:00:00Z",
              },
            ],
          };
        }
        if (sql.includes("INSERT INTO users")) {
          userInsertParams = params;
          return {
            rows: [
              {
                id: 101,
                company_id: params[0],
                employee_id: params[1],
                name: params[2],
                email: params[3],
                role: params[5],
                status: params[6],
                created_at: "2026-12-07T00:00:00Z",
              },
            ],
          };
        }
        return { rows: [] };
      },
      release() {},
    };
    t.mock.method(pool, "connect", async () => mockClient);

    const result = await companyModel.registerCompanyWithAdmin({
      companyName: "Acme Corp",
      companyEmail: "Info@Acme.INVALID",
      adminName: "Alice Admin",
      adminEmail: "Alice@Acme.INVALID",
      password: "Kx9#mQ2!vL7@pR4",
    });

    assert.ok(queries.some((q) => q.sql === "BEGIN"));
    assert.ok(queries.some((q) => q.sql === "COMMIT"));
    assert.equal(result.company.id, 77);
    assert.equal(result.company.email, "info@acme.invalid");
    assert.equal(result.user.company_id, 77);
    assert.equal(result.user.email, "alice@acme.invalid");
    assert.equal(result.user.role, "Admin");
    assert.equal(result.user.status, "Active");
    assert.equal(result.user.password_hash, undefined);

    // Verify exact INSERT parameters: companyId=77, employeeId=null, role='Admin', status='Active', token_version=1
    assert.equal(userInsertParams[0], 77);
    assert.equal(userInsertParams[1], null);
    assert.equal(userInsertParams[5], "Admin");
    assert.equal(userInsertParams[6], "Active");
    assert.equal(userInsertParams[7], 1);
    assert.equal(
      await bcrypt.compare("Kx9#mQ2!vL7@pR4", userInsertParams[4]),
      true
    );
  });

  test("ignores role and companyId from request body (prevents Super Admin escalation)", async (t) => {
    let capturedArgs = null;
    t.mock.method(companyModel, "registerCompanyWithAdmin", async (args) => {
      capturedArgs = args;
      return {
        company: { id: 88, name: args.companyName, email: "safe@co.invalid" },
        user: {
          id: 201,
          company_id: 88,
          name: args.adminName,
          email: "admin@co.invalid",
          role: "Admin",
          status: "Active",
        },
      };
    });

    const req = {
      body: {
        companyName: "Safe Co",
        companyEmail: "safe@co.invalid",
        adminName: "Boss",
        adminEmail: "admin@co.invalid",
        password: "Kx9#mQ2!vL7@pR4",
        role: "Super Admin",
        companyId: 999,
      },
    };
    const res = buildMockRes();
    await companyController.registerCompany(req, res);

    assert.equal(res.statusCode, 201);
    assert.equal(capturedArgs.role, undefined);
    assert.equal(capturedArgs.companyId, undefined);
    assert.equal(res.body.user.role, "Admin");
    assert.equal(res.body.user.company_id, 88);
  });

  test("returns 409 and rolls back on duplicate companyEmail", async (t) => {
    const queriesCompanyDup = [];
    t.mock.method(pool, "connect", async () => ({
      async query(sql) {
        queriesCompanyDup.push(sql.trim());
        if (sql.includes("FROM companies")) {
          return { rows: [{ id: 1 }] };
        }
        return { rows: [] };
      },
      release() {},
    }));

    const req = {
      body: {
        companyName: "Dup Co",
        companyEmail: "dup@example.invalid",
        adminName: "Admin",
        adminEmail: "fresh@example.invalid",
        password: "Kx9#mQ2!vL7@pR4",
      },
    };
    const res = buildMockRes();
    await companyController.registerCompany(req, res);
    assert.equal(res.statusCode, 409);
    assert.ok(queriesCompanyDup.some((q) => q === "ROLLBACK"));
  });

  test("returns 409 and rolls back on duplicate adminEmail", async (t) => {
    const queriesUserDup = [];
    t.mock.method(pool, "connect", async () => ({
      async query(sql) {
        queriesUserDup.push(sql.trim());
        if (sql.includes("FROM companies")) {
          return { rows: [] };
        }
        if (sql.includes("FROM users")) {
          return { rows: [{ id: 9 }] };
        }
        return { rows: [] };
      },
      release() {},
    }));

    const req = {
      body: {
        companyName: "Fresh Co",
        companyEmail: "fresh@example.invalid",
        adminName: "Admin",
        adminEmail: "existing-user@example.invalid",
        password: "Kx9#mQ2!vL7@pR4",
      },
    };
    const res = buildMockRes();
    await companyController.registerCompany(req, res);
    assert.equal(res.statusCode, 409);
    assert.ok(queriesUserDup.some((q) => q === "ROLLBACK"));
  });

  test("controller maps PostgreSQL 23505 unique constraint error to 409", async (t) => {
    t.mock.method(companyModel, "registerCompanyWithAdmin", async () => {
      const err = new Error("duplicate key");
      err.code = "23505";
      throw err;
    });
    const req = {
      body: {
        companyName: "Fresh Co",
        companyEmail: "fresh@example.invalid",
        adminName: "Admin",
        adminEmail: "existing-user@example.invalid",
        password: "Kx9#mQ2!vL7@pR4",
      },
    };
    const res = buildMockRes();
    await companyController.registerCompany(req, res);
    assert.equal(res.statusCode, 409);
  });

  test("rolls back company insert if user insert fails mid-transaction", async (t) => {
    const queries = [];
    let released = false;
    t.mock.method(pool, "connect", async () => ({
      async query(sql) {
        queries.push(sql.trim());
        if (sql.includes("FROM companies") || sql.includes("FROM users")) {
          return { rows: [] };
        }
        if (sql.includes("INSERT INTO companies")) {
          return {
            rows: [{ id: 500, name: "Rollback Co", email: "rb@co.invalid" }],
          };
        }
        if (sql.includes("INSERT INTO users")) {
          throw new Error("Simulated user insert failure");
        }
        return { rows: [] };
      },
      release() {
        released = true;
      },
    }));

    await assert.rejects(() =>
      companyModel.registerCompanyWithAdmin({
        companyName: "Rollback Co",
        companyEmail: "rb@co.invalid",
        adminName: "Admin",
        adminEmail: "admin@rb.invalid",
        password: "Kx9#mQ2!vL7@pR4",
      })
    );

    assert.ok(queries.some((q) => q === "ROLLBACK"));
    assert.equal(
      queries.some((q) => q === "COMMIT"),
      false
    );
    assert.equal(released, true);
  });
});

test.describe("Live PostgreSQL & HTTP integration for POST /companies/register (auto-rolled back)", () => {
  let server;
  let port;

  test.before(async () => {
    server = await new Promise((resolve) => {
      const s = app.listen(0, "127.0.0.1", () => resolve(s));
    });
    port = server.address().port;
  });

  test.after(async () => {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    await pool.end();
  });

  test("creates company + Admin, prevents escalation, allows Admin login/CRM, enforces 409 rollback, and hits 429 after 5 attempts", async (t) => {
    const client = await pool.connect();
    const savepointClient = createSavepointClient(client);

    try {
      await client.query("BEGIN");
      t.mock.method(pool, "connect", async () => savepointClient);
      t.mock.method(pool, "query", (sql, params) => client.query(sql, params));

      const unique = Date.now();
      const companyEmail = `RegCo-${unique}@Example.INVALID`;
      const adminEmail = `RegAdmin-${unique}@Example.INVALID`;
      const strongPassword = "Signup#Pass2026!";

      // Attempt 1: Public registration (with injected escalation fields in body -> must be ignored)
      const signupRes = await httpRequest(port, "POST", "/companies/register", {
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          companyName: `Signup Test Co ${unique}`,
          companyEmail,
          adminName: "Signup Admin",
          adminEmail,
          password: strongPassword,
          role: "Super Admin",
          companyId: 1,
        }),
      });
      assert.equal(signupRes.status, 201);
      assert.equal(signupRes.body.company.email, companyEmail.toLowerCase());
      assert.equal(signupRes.body.user.email, adminEmail.toLowerCase());
      assert.equal(signupRes.body.user.role, "Admin");
      assert.equal(signupRes.body.user.status, "Active");
      assert.equal(signupRes.body.user.company_id, signupRes.body.company.id);
      assert.equal(signupRes.body.user.password_hash, undefined);

      // Verify token_version = 1 in DB
      const dbUserRow = (
        await client.query(
          "SELECT token_version, role, status FROM public.users WHERE id = $1",
          [signupRes.body.user.id]
        )
      ).rows[0];
      assert.equal(dbUserRow.token_version, 1);
      assert.equal(dbUserRow.role, "Admin");
      assert.equal(dbUserRow.status, "Active");

      // New Admin can immediately log in via POST /users/login
      const loginRes = await httpRequest(port, "POST", "/users/login", {
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: adminEmail.toUpperCase(),
          password: strongPassword,
        }),
      });
      assert.equal(loginRes.status, 200);
      const token = loginRes.body.token;
      assert.ok(token);

      // New Admin can access tenant dashboard (200) and cannot access Super Admin /companies (403)
      const dashRes = await httpRequest(port, "GET", "/dashboard", {
        headers: { Authorization: `Bearer ${token}` },
      });
      assert.equal(dashRes.status, 200);

      const companiesRes = await httpRequest(port, "GET", "/companies", {
        headers: { Authorization: `Bearer ${token}` },
      });
      assert.equal(companiesRes.status, 403);

      // Attempt 2: Duplicate adminEmail with new companyEmail -> 409 and company count unchanged
      const countBeforeDup = (
        await client.query("SELECT COUNT(*)::int AS cnt FROM public.companies")
      ).rows[0].cnt;

      const dupRes = await httpRequest(port, "POST", "/companies/register", {
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          companyName: "Another Co",
          companyEmail: `another-${unique}@example.invalid`,
          adminName: "Dup Admin",
          adminEmail: adminEmail.toUpperCase(),
          password: strongPassword,
        }),
      });
      assert.equal(dupRes.status, 409);

      const countAfterDup = (
        await client.query("SELECT COUNT(*)::int AS cnt FROM public.companies")
      ).rows[0].cnt;
      assert.equal(countAfterDup, countBeforeDup);

      // Attempt 3: Weak password -> 400
      const weakRes = await httpRequest(port, "POST", "/companies/register", {
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          companyName: "Weak Co",
          companyEmail: `weak-${unique}@example.invalid`,
          adminName: "Weak Admin",
          adminEmail: `weakadmin-${unique}@example.invalid`,
          password: "Password1!",
        }),
      });
      assert.equal(weakRes.status, 400);

      // Attempts 4 & 5 succeed/validate (400), Attempt 6 hits dedicated rate limit (429)
      for (let attempt = 4; attempt <= 6; attempt++) {
        const r = await httpRequest(port, "POST", "/companies/register", {
          headers: { "Content-Type": "application/json" },
          body: "{}",
        });
        if (attempt <= 5) {
          assert.equal(r.status, 400, `Attempt ${attempt} expected 400`);
        } else {
          assert.equal(r.status, 429, "Attempt 6 expected 429");
        }
      }
    } finally {
      await client.query("ROLLBACK");
      client.release();
    }
  });
});
