const test = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

require("dotenv").config({
  path: require("path").resolve(__dirname, "../.env"),
  quiet: true,
});

const pool = require("../config/database");
const app = require("../server");
const userController = require("../modules/users/user.controller");
const userModel = require("../modules/users/user.model");
const authMiddleware = require("../middleware/auth.middleware");
const {
  validateStrongPasswordValue,
} = require("../validators/password.validator");
const {
  registerValidation,
  validate,
} = require("../validators/user.validator");
const {
  createCompanyAdminValidation,
} = require("../validators/company.validator");
const { JWT_ALGORITHM, getJwtSecret } = require("../config/jwt");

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

const runValidationChain = async (chains, req) => {
  for (const middleware of chains) {
    await middleware.run(req);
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
          let parsed = null;
          try {
            parsed = JSON.parse(data);
          } catch {
            parsed = data;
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
        const sp = `sp_pw_${++spId}`;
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

test.describe("Shared strong password validation", () => {
  test("rejects weak, whitespace-only, out-of-range UTF-8 bytes, and common passwords", () => {
    const invalidCases = [
      "Ab1!xyz", // 7 bytes
      "A1!a" + "x".repeat(69), // 73 bytes
      "Ab1!" + "€".repeat(24), // 76 UTF-8 bytes despite 28 chars
      "        ", // whitespace only
      "strongp@ss1", // no uppercase
      "STRONGP@SS1", // no lowercase
      "StrongP@ss!", // no number
      "StrongPass1", // no special char
      "Strong Pass1", // space does not count as special char
      "Password1!", // common weak
      "Admin@123", // common weak
      "Markaz@123", // common weak
    ];

    for (const candidate of invalidCases) {
      assert.throws(() => validateStrongPasswordValue(candidate));
    }

    assert.equal(validateStrongPasswordValue("Kx9#mQ2!vL7@pR4"), true);
    assert.equal(validateStrongPasswordValue("Tr4!n#9Zp2@Lq8W"), true);
  });

  test("registerValidation and createCompanyAdminValidation share strong password rules and lowercase email", async () => {
    const regWeak = await runValidationChain(registerValidation, {
      body: {
        name: "Test User",
        email: "Test.Admin@Example.COM",
        password: "Password1!",
        role: "Employee",
      },
      params: {},
    });
    assert.equal(regWeak.passed, false);
    assert.equal(regWeak.res.statusCode, 400);

    const adminWeak = await runValidationChain(createCompanyAdminValidation, {
      body: {
        name: "Company Admin",
        email: "Owner@Example.COM",
        password: "        ",
      },
      params: { id: "1" },
    });
    assert.equal(adminWeak.passed, false);
    assert.equal(adminWeak.res.statusCode, 400);

    const regStrongReq = {
      body: {
        name: "Test User",
        email: "User.Mixed@Example.COM",
        password: "Kx9#mQ2!vL7@pR4",
        role: "Manager",
      },
      params: {},
    };
    const regStrong = await runValidationChain(registerValidation, regStrongReq);
    assert.equal(regStrong.passed, true);
    assert.equal(regStrongReq.body.email, "user.mixed@example.com");
  });
});

test.describe("Registration role allowlist, email normalization & login timing protection", () => {
  test("registerUser enforces explicit Manager/Employee allowlist", async () => {
    for (const disallowedRole of ["Admin", "Super Admin", "Owner", "Moderator"]) {
      const req = {
        user: { companyId: 1 },
        body: {
          name: "Attempted Escalation",
          email: "esc@example.invalid",
          password: "Kx9#mQ2!vL7@pR4",
          role: disallowedRole,
        },
      };
      const res = buildMockRes();
      await userController.registerUser(req, res);
      assert.equal(res.statusCode, 403);
    }
  });

  test("registerUser normalizes email to lowercase before storing", async (t) => {
    let insertedEmail = null;
    t.mock.method(pool, "query", async (sql, params) => {
      if (sql.includes("LOWER(email)")) {
        return { rows: [] };
      }
      if (sql.includes("INSERT INTO users")) {
        insertedEmail = params[3];
        return {
          rows: [
            {
              id: 50,
              company_id: 1,
              employee_id: null,
              name: params[2],
              email: params[3],
              role: params[5],
              status: params[6],
            },
          ],
        };
      }
      return { rows: [] };
    });

    const user = await userModel.registerUser(
      1,
      null,
      "Normalized User",
      "Mixed.Case@Example.INVALID",
      "Kx9#mQ2!vL7@pR4",
      "Employee",
      "Active"
    );

    assert.equal(insertedEmail, "mixed.case@example.invalid");
    assert.equal(user.email, "mixed.case@example.invalid");
  });

  test("loginUser executes dummy bcrypt.compare when email does not exist", async (t) => {
    let compareCalled = false;
    t.mock.method(pool, "query", async () => ({ rows: [] }));
    t.mock.method(bcrypt, "compare", async () => {
      compareCalled = true;
      return false;
    });

    const result = await userModel.loginUser(
      "Missing.User@Example.INVALID",
      "Kx9#mQ2!vL7@pR4"
    );

    assert.equal(compareCalled, true);
    assert.equal(result, null);
  });
});

test.describe("changePassword security & self-scoping", () => {
  test("controller always uses req.user.userId and ignores userId in request body", async (t) => {
    let calledWithUserId = null;
    t.mock.method(userModel, "changePassword", async (userId) => {
      calledWithUserId = userId;
    });

    const req = {
      user: { userId: 123, companyId: 1, role: "Employee" },
      body: {
        userId: 999,
        currentPassword: "OldStrong#1Pass",
        newPassword: "NewStrong!2Pass",
      },
    };
    const res = buildMockRes();
    await userController.changePassword(req, res);

    assert.equal(calledWithUserId, 123);
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.token, undefined);
  });

  test("wrong currentPassword fails with 401 and does not modify password_hash or token_version", async (t) => {
    const oldHash = await bcrypt.hash("CorrectOld#1Pass", 4);
    const queries = [];
    const mockClient = {
      async query(sql) {
        queries.push(sql.trim());
        if (sql.includes("FOR UPDATE")) {
          return {
            rows: [{ id: 10, password_hash: oldHash, status: "Active" }],
          };
        }
        return { rows: [] };
      },
      release() {},
    };
    t.mock.method(pool, "connect", async () => mockClient);

    await assert.rejects(
      () =>
        userModel.changePassword(10, "WrongCurrent#1!", "NewStrong!2Pass"),
      (err) => err.statusCode === 401
    );

    assert.ok(queries.some((q) => q === "ROLLBACK"));
    assert.equal(
      queries.some((q) => q.includes("UPDATE users")),
      false
    );
  });

  test("successful changePassword updates password_hash and increments token_version atomically", async (t) => {
    const oldHash = await bcrypt.hash("OldStrong#1Pass", 4);
    let updatedParams = null;
    const queries = [];
    const mockClient = {
      async query(sql, params) {
        queries.push(sql.trim());
        if (sql.includes("FOR UPDATE")) {
          return {
            rows: [{ id: 10, password_hash: oldHash, status: "Active" }],
          };
        }
        if (sql.includes("UPDATE users")) {
          updatedParams = params;
          return { rows: [{ id: 10 }] };
        }
        return { rows: [] };
      },
      release() {},
    };
    t.mock.method(pool, "connect", async () => mockClient);

    await userModel.changePassword(
      10,
      "OldStrong#1Pass",
      "NewStrong!2Pass"
    );

    assert.ok(queries.some((q) => q === "BEGIN"));
    assert.ok(queries.some((q) => q.includes("FOR UPDATE")));
    assert.ok(
      queries.some(
        (q) =>
          q.includes("password_hash = $1") &&
          q.includes("token_version = token_version + 1")
      )
    );
    assert.ok(queries.some((q) => q === "COMMIT"));
    assert.equal(updatedParams[1], 10);
    assert.equal(await bcrypt.compare("NewStrong!2Pass", updatedParams[0]), true);
  });
});

test.describe("Live PostgreSQL & HTTP password change, revocation, and rate-limit tests", () => {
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

  test("end-to-end password change for all roles, old-token rejection, new-password login, and zero persisted DB changes", async (t) => {
    const client = await pool.connect();
    const savepointClient = createSavepointClient(client);

    try {
      await client.query("BEGIN");
      t.mock.method(pool, "connect", async () => savepointClient);
      t.mock.method(pool, "query", (sql, params) => client.query(sql, params));

      const companyRes = await client.query(
        "SELECT id FROM public.companies ORDER BY id ASC LIMIT 1"
      );
      const companyId = companyRes.rows[0].id;

      const initialPassword = "Initial#Pass2026";
      const updatedPassword = "Rotated!Pass2026";
      const initialHash = await bcrypt.hash(initialPassword, 10);
      const email = `pw-test-${Date.now()}@example.invalid`;

      // Seed a temporary Employee user inside the rolled-back transaction
      await client.query(
        `INSERT INTO public.users
          (company_id, employee_id, name, email, password_hash, role, status)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [companyId, null, "Password Tester", email, initialHash, "Employee", "Active"]
      );

      // 1. Login with mixed-case email + initial password
      const login1 = await httpRequest(port, "POST", "/users/login", {
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.toUpperCase(),
          password: initialPassword,
        }),
      });
      assert.equal(login1.status, 200);
      const oldToken = login1.body.token;
      assert.ok(oldToken);

      // 2. Old token works on protected endpoint
      const dash1 = await httpRequest(port, "GET", "/dashboard", {
        headers: { Authorization: `Bearer ${oldToken}` },
      });
      assert.equal(dash1.status, 200);

      // 3. Weak newPassword rejected (400)
      const weakChange = await httpRequest(port, "POST", "/users/change-password", {
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${oldToken}`,
        },
        body: JSON.stringify({
          currentPassword: initialPassword,
          newPassword: "Password1!",
        }),
      });
      assert.equal(weakChange.status, 400);

      // 4. Wrong currentPassword rejected (401)
      const wrongChange = await httpRequest(port, "POST", "/users/change-password", {
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${oldToken}`,
        },
        body: JSON.stringify({
          currentPassword: "WrongCurrent#99",
          newPassword: updatedPassword,
        }),
      });
      assert.equal(wrongChange.status, 401);

      // 5. Valid password change succeeds (200), returns no token, and ignores body.userId
      const okChange = await httpRequest(port, "POST", "/users/change-password", {
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${oldToken}`,
        },
        body: JSON.stringify({
          userId: 999999,
          currentPassword: initialPassword,
          newPassword: updatedPassword,
        }),
      });
      assert.equal(okChange.status, 200);
      assert.equal(okChange.body.token, undefined);

      // 6. Old JWT is immediately rejected (401) due to bumped token_version
      const dashOld = await httpRequest(port, "GET", "/dashboard", {
        headers: { Authorization: `Bearer ${oldToken}` },
      });
      assert.equal(dashOld.status, 401);

      // 7. Old password login fails (401)
      const oldLoginRetry = await httpRequest(port, "POST", "/users/login", {
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password: initialPassword }),
      });
      assert.equal(oldLoginRetry.status, 401);

      // 8. New password login succeeds (200) and issues fresh working token
      const newLogin = await httpRequest(port, "POST", "/users/login", {
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password: updatedPassword }),
      });
      assert.equal(newLogin.status, 200);
      const newToken = newLogin.body.token;
      assert.ok(newToken);
      const decodedNew = jwt.verify(newToken, getJwtSecret(), {
        algorithms: [JWT_ALGORITHM],
      });
      assert.equal(decodedNew.tokenVersion, 2);

      const dashNew = await httpRequest(port, "GET", "/dashboard", {
        headers: { Authorization: `Bearer ${newToken}` },
      });
      assert.equal(dashNew.status, 200);

      // 9. Verify all 4 roles are permitted through roleMiddleware on /users/change-password
      for (const role of ["Super Admin", "Admin", "Manager", "Employee"]) {
        const roleEmail = `role-${role.toLowerCase().replace(/\s+/g, "-")}-${Date.now()}@example.invalid`;
        const rHash = await bcrypt.hash(initialPassword, 4);
        const ins = await client.query(
          `INSERT INTO public.users
            (company_id, employee_id, name, email, password_hash, role, status)
           VALUES ($1, $2, $3, $4, $5, $6, $7)
           RETURNING id, company_id, role, token_version`,
          [companyId, null, role, roleEmail, rHash, role, "Active"]
        );
        const u = ins.rows[0];
        const rToken = jwt.sign(
          {
            userId: u.id,
            companyId: u.company_id,
            role: u.role,
            tokenVersion: u.token_version,
          },
          getJwtSecret(),
          { algorithm: JWT_ALGORITHM, expiresIn: "15m" }
        );
        const rRes = await httpRequest(port, "POST", "/users/change-password", {
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${rToken}`,
          },
          body: JSON.stringify({
            currentPassword: initialPassword,
            newPassword: updatedPassword,
          }),
        });
        assert.equal(rRes.status, 200, `Expected role ${role} to be allowed`);
      }

      // 10. Auth & rate limit check on /users/change-password (7 hits already sent above; push past 10 -> 429)
      for (let i = 1; i <= 4; i++) {
        const res = await httpRequest(port, "POST", "/users/change-password");
        if (i <= 3) assert.equal(res.status, 401);
        else assert.equal(res.status, 429);
      }
    } finally {
      await client.query("ROLLBACK");
      client.release();
    }
  });
});
  