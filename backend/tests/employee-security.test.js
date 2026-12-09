const test = require("node:test");
const assert = require("node:assert/strict");
const jwt = require("jsonwebtoken");

require("dotenv").config({
  path: require("path").resolve(__dirname, "../.env"),
  quiet: true,
});

const pool = require("../config/database");
const employeeModel = require("../modules/employees/employee.model");
const employeeController = require("../modules/employees/employee.controller");
const userModel = require("../modules/users/user.model");
const authMiddleware = require("../middleware/auth.middleware");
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

const signToken = (payload) =>
  jwt.sign(payload, getJwtSecret(), {
    algorithm: JWT_ALGORITHM,
    expiresIn: "15m",
  });

const createSavepointClient = (realClient) => {
  let spId = 0;
  const stack = [];
  return {
    async query(sql, params) {
      const normalized = typeof sql === "string" ? sql.trim().toUpperCase() : "";
      if (normalized === "BEGIN") {
        const sp = `sp_emp_${++spId}`;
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

test.describe("Employee account security rules (unit & transactional mocks)", () => {
  test("preserves existing status when status is omitted from PUT update", async (t) => {
    const queries = [];
    const mockClient = {
      async query(sql, params) {
        queries.push({ sql: sql.trim(), params });
        if (sql.includes("SELECT id, status") && sql.includes("FOR UPDATE")) {
          return { rows: [{ id: 12, status: "Inactive" }] };
        }
        if (sql.includes("SELECT id, role, status") && sql.includes("FOR UPDATE")) {
          return { rows: [] };
        }
        if (sql.includes("UPDATE employees")) {
          return { rows: [{ id: 12, status: params[7] }] };
        }
        return { rows: [] };
      },
      release() {},
    };
    t.mock.method(pool, "connect", async () => mockClient);

    const updated = await employeeModel.updateEmployee(
      12,
      "Sara",
      "Khan",
      "sara@example.invalid",
      "555-0100",
      "Analyst",
      "Ops",
      "2025-01-01",
      undefined,
      null,
      5,
      { userId: 1, role: "Admin" }
    );

    assert.equal(updated.status, "Inactive");
    assert.ok(queries.some((q) => q.sql === "BEGIN"));
    assert.ok(queries.some((q) => q.sql.includes("FOR UPDATE")));
    assert.ok(queries.some((q) => q.sql === "COMMIT"));
    assert.equal(
      queries.some((q) => q.sql.includes("UPDATE users")),
      false
    );
  });

  test("deactivates linked users and increments token_version atomically when status changes to Inactive", async (t) => {
    const queries = [];
    const mockClient = {
      async query(sql, params) {
        queries.push({ sql: sql.trim(), params });
        if (sql.includes("SELECT id, status") && sql.includes("FOR UPDATE")) {
          return { rows: [{ id: 15, status: "Active" }] };
        }
        if (sql.includes("SELECT id, role, status") && sql.includes("FOR UPDATE")) {
          return { rows: [{ id: 88, role: "Employee", status: "Active" }] };
        }
        if (sql.includes("UPDATE employees")) {
          return { rows: [{ id: 15, status: "Inactive" }] };
        }
        return { rows: [] };
      },
      release() {},
    };
    t.mock.method(pool, "connect", async () => mockClient);

    const updated = await employeeModel.updateEmployee(
      15,
      "Ali",
      "Raza",
      "ali@example.invalid",
      "555-0101",
      "Rep",
      "Sales",
      "2025-01-01",
      "Inactive",
      null,
      5,
      { userId: 1, role: "Admin" }
    );

    assert.equal(updated.status, "Inactive");
    const userUpdate = queries.find((q) => q.sql.includes("UPDATE users"));
    assert.ok(userUpdate);
    assert.match(userUpdate.sql, /status\s*=\s*'Inactive'/);
    assert.match(userUpdate.sql, /token_version\s*=\s*token_version\s*\+\s*1/);
    assert.deepEqual(userUpdate.params, [15, 5]);
    assert.ok(queries.some((q) => q.sql === "COMMIT"));
  });

  test("STRICT reactivation policy: Inactive -> Active does NOT reactivate linked users", async (t) => {
    const queries = [];
    const mockClient = {
      async query(sql, params) {
        queries.push({ sql: sql.trim(), params });
        if (sql.includes("SELECT id, status") && sql.includes("FOR UPDATE")) {
          return { rows: [{ id: 15, status: "Inactive" }] };
        }
        if (sql.includes("SELECT id, role, status") && sql.includes("FOR UPDATE")) {
          return { rows: [{ id: 88, role: "Employee", status: "Inactive" }] };
        }
        if (sql.includes("UPDATE employees")) {
          return { rows: [{ id: 15, status: "Active" }] };
        }
        return { rows: [] };
      },
      release() {},
    };
    t.mock.method(pool, "connect", async () => mockClient);

    const updated = await employeeModel.updateEmployee(
      15,
      "Ali",
      "Raza",
      "ali@example.invalid",
      "555-0101",
      "Rep",
      "Sales",
      "2025-01-01",
      "Active",
      null,
      5,
      { userId: 1, role: "Admin" }
    );

    assert.equal(updated.status, "Active");
    assert.equal(
      queries.some((q) => q.sql.includes("UPDATE users")),
      false
    );
  });

  test("Active-to-Active edits preserve independently suspended users", async (t) => {
    const queries = [];
    const mockClient = {
      async query(sql, params) {
        queries.push({ sql: sql.trim(), params });
        if (sql.includes("SELECT id, status") && sql.includes("FOR UPDATE")) {
          return { rows: [{ id: 22, status: "Active" }] };
        }
        if (sql.includes("SELECT id, role, status") && sql.includes("FOR UPDATE")) {
          return { rows: [{ id: 91, role: "Employee", status: "Inactive" }] };
        }
        if (sql.includes("UPDATE employees")) {
          return { rows: [{ id: 22, status: "Active" }] };
        }
        return { rows: [] };
      },
      release() {},
    };
    t.mock.method(pool, "connect", async () => mockClient);

    const updated = await employeeModel.updateEmployee(
      22,
      "Nida",
      "Tariq",
      "nida@example.invalid",
      "555-0199",
      "Senior Rep",
      "Sales",
      "2025-01-01",
      "Active",
      null,
      5,
      { userId: 1, role: "Admin" }
    );

    assert.equal(updated.status, "Active");
    assert.equal(
      queries.some((q) => q.sql.includes("UPDATE users")),
      false
    );
  });

  for (const protectedRole of ["Admin", "Super Admin"]) {
    test(`blocks Manager from changing status of employee linked to ${protectedRole} account`, async (t) => {
      const queries = [];
      const mockClient = {
        async query(sql) {
          queries.push(sql.trim());
          if (sql.includes("SELECT id, status") && sql.includes("FOR UPDATE")) {
            return { rows: [{ id: 30, status: "Active" }] };
          }
          if (sql.includes("SELECT id, role, status") && sql.includes("FOR UPDATE")) {
            return { rows: [{ id: 7, role: protectedRole, status: "Active" }] };
          }
          return { rows: [] };
        },
        release() {},
      };
      t.mock.method(pool, "connect", async () => mockClient);

      await assert.rejects(
        () =>
          employeeModel.updateEmployee(
            30,
            "Zain",
            "Malik",
            "zain@example.invalid",
            "555-0105",
            "Lead",
            "Exec",
            "2025-01-01",
            "Inactive",
            null,
            5,
            { userId: 50, role: "Manager" }
          ),
        (err) => err.statusCode === 403
      );
      assert.ok(queries.some((q) => q === "ROLLBACK"));
      assert.equal(
        queries.some((q) => q.includes("UPDATE employees")),
        false
      );
    });
  }

  test("blocks users from deactivating their own linked employee account", async (t) => {
    const queries = [];
    const mockClient = {
      async query(sql) {
        queries.push(sql.trim());
        if (sql.includes("SELECT id, status") && sql.includes("FOR UPDATE")) {
          return { rows: [{ id: 40, status: "Active" }] };
        }
        if (sql.includes("SELECT id, role, status") && sql.includes("FOR UPDATE")) {
          return { rows: [{ id: 77, role: "Admin", status: "Active" }] };
        }
        return { rows: [] };
      },
      release() {},
    };
    t.mock.method(pool, "connect", async () => mockClient);

    await assert.rejects(
      () =>
        employeeModel.updateEmployee(
          40,
          "Self",
          "Admin",
          "self@example.invalid",
          "555-0111",
          "Admin",
          "Ops",
          "2025-01-01",
          "Inactive",
          null,
          5,
          { userId: 77, role: "Admin" }
        ),
      (err) => err.statusCode === 400
    );
    assert.ok(queries.some((q) => q === "ROLLBACK"));
  });

  test("registerUser rejects linking a user account to an Inactive employee", async (t) => {
    t.mock.method(pool, "query", async () => ({
      rows: [{ id: 55, status: "Inactive" }],
    }));

    await assert.rejects(
      () =>
        userModel.registerUser(
          5,
          55,
          "New User",
          "newuser@example.invalid",
          "StrongPass#123",
          "Employee",
          "Active"
        ),
      (err) =>
        err.statusCode === 400 &&
        /inactive employee/i.test(err.message)
    );
  });

  test("deleteEmployee maps PostgreSQL 23503 foreign key violation to 400", async (t) => {
    t.mock.method(employeeModel, "deleteEmployee", async () => {
      const err = new Error("update or delete on table employees violates foreign key constraint");
      err.code = "23503";
      throw err;
    });

    const req = { params: { id: "12" }, user: { companyId: 5 } };
    const res = buildMockRes();
    await employeeController.deleteEmployee(req, res);

    assert.equal(res.statusCode, 400);
    assert.match(res.body.message, /Cannot delete employee/i);
  });
});

test.describe("Live PostgreSQL transactional verification (auto-rolled back)", () => {
  test.after(async () => {
    await pool.end();
  });

  test("executes real SQL deactivation, strict reactivation, auth revocation, inactive registration rejection, and 23503 delete check without persisting rows", async (t) => {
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

      // Seed an active employee, an active linked employee-user, and a separate Admin actor inside the rolled-back transaction
      const empRes = await client.query(
        `INSERT INTO public.employees
          (first_name, last_name, email, phone, job_title, department, joining_date, status, profile_image, company_id)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
         RETURNING id`,
        [
          "TxTest",
          "Worker",
          `tx-worker-${Date.now()}@example.invalid`,
          "555-9000",
          "Engineer",
          "Tech",
          "2025-01-01",
          "Active",
          null,
          companyId,
        ]
      );
      const employeeId = empRes.rows[0].id;

      const userRes = await client.query(
        `INSERT INTO public.users
          (company_id, employee_id, name, email, password_hash, role, status)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING id, company_id, role, status, token_version`,
        [
          companyId,
          employeeId,
          "Tx Linked User",
          `tx-user-${Date.now()}@example.invalid`,
          "$2a$10$syntheticplaceholderhashdonotuse000000000000000000000",
          "Employee",
          "Active",
        ]
      );
      const linkedUser = userRes.rows[0];
      const actorAdmin = { userId: linkedUser.id + 100000, role: "Admin" };

      // 1. Pre-deactivation JWT works through real authMiddleware query
      const oldToken = signToken({
        userId: linkedUser.id,
        companyId: linkedUser.company_id,
        role: linkedUser.role,
        tokenVersion: linkedUser.token_version,
      });
      const okRes = buildMockRes();
      let passed = false;
      await authMiddleware(
        { headers: { authorization: `Bearer ${oldToken}` } },
        okRes,
        () => {
          passed = true;
        }
      );
      assert.equal(passed, true);

      // 2. Real FK 23503 handled as 400 by deleteEmployee controller while user references employee
      await client.query("SAVEPOINT sp_delete_fk");
      const delRes = buildMockRes();
      await employeeController.deleteEmployee(
        { params: { id: String(employeeId) }, user: { companyId } },
        delRes
      );
      await client.query("ROLLBACK TO SAVEPOINT sp_delete_fk");
      assert.equal(delRes.statusCode, 400);

      // 2b. Active-to-Active edit preserves an independently suspended linked user
      await client.query(
        "UPDATE public.users SET status = 'Inactive' WHERE id = $1",
        [linkedUser.id]
      );
      const activeToActive = await employeeModel.updateEmployee(
        employeeId,
        "TxTest",
        "Worker",
        `tx-worker-${Date.now()}@example.invalid`,
        "555-9000",
        "Senior Engineer",
        "Tech",
        "2025-01-01",
        "Active",
        null,
        companyId,
        actorAdmin
      );
      assert.equal(activeToActive.status, "Active");
      const preservedInactive = (
        await client.query(
          "SELECT status, token_version FROM public.users WHERE id = $1",
          [linkedUser.id]
        )
      ).rows[0];
      assert.equal(preservedInactive.status, "Inactive");
      assert.equal(preservedInactive.token_version, linkedUser.token_version);

      // Restore linkedUser to Active before testing Active -> Inactive deactivation
      await client.query(
        "UPDATE public.users SET status = 'Active' WHERE id = $1",
        [linkedUser.id]
      );

      // 3. Deactivate employee -> linked user becomes Inactive and token_version becomes 2
      const deactivated = await employeeModel.updateEmployee(
        employeeId,
        "TxTest",
        "Worker",
        `tx-worker-${Date.now()}@example.invalid`,
        "555-9000",
        "Engineer",
        "Tech",
        "2025-01-01",
        "Inactive",
        null,
        companyId,
        actorAdmin
      );
      assert.equal(deactivated.status, "Inactive");

      const afterDeactUser = (
        await client.query(
          "SELECT status, token_version FROM public.users WHERE id = $1",
          [linkedUser.id]
        )
      ).rows[0];
      assert.equal(afterDeactUser.status, "Inactive");
      assert.equal(afterDeactUser.token_version, linkedUser.token_version + 1);

      // 4. Old JWT immediately blocked with 403
      const inactiveRes = buildMockRes();
      let blockedPassed = false;
      await authMiddleware(
        { headers: { authorization: `Bearer ${oldToken}` } },
        inactiveRes,
        () => {
          blockedPassed = true;
        }
      );
      assert.equal(blockedPassed, false);
      assert.equal(inactiveRes.statusCode, 403);

      // 5. Registration against Inactive employee is rejected with 400
      await assert.rejects(
        () =>
          userModel.registerUser(
            companyId,
            employeeId,
            "Blocked Link",
            `tx-blocked-${Date.now()}@example.invalid`,
            "StrongPass#123",
            "Employee",
            "Active"
          ),
        (err) => err.statusCode === 400
      );

      // 6. Strict reactivation: employee returns to Active, linked user STAYS Inactive and token_version stays 2
      const reactivated = await employeeModel.updateEmployee(
        employeeId,
        "TxTest",
        "Worker",
        `tx-worker-${Date.now()}@example.invalid`,
        "555-9000",
        "Engineer",
        "Tech",
        "2025-01-01",
        "Active",
        null,
        companyId,
        actorAdmin
      );
      assert.equal(reactivated.status, "Active");

      const afterReactUser = (
        await client.query(
          "SELECT status, token_version FROM public.users WHERE id = $1",
          [linkedUser.id]
        )
      ).rows[0];
      assert.equal(afterReactUser.status, "Inactive");
      assert.equal(afterReactUser.token_version, linkedUser.token_version + 1);

      // 7. Even if Admin manually reactivates user, pre-deactivation JWT still fails with 401 due to bumped token_version
      await client.query(
        "UPDATE public.users SET status = 'Active' WHERE id = $1",
        [linkedUser.id]
      );
      const staleAfterReenableRes = buildMockRes();
      let stalePassed = false;
      await authMiddleware(
        { headers: { authorization: `Bearer ${oldToken}` } },
        staleAfterReenableRes,
        () => {
          stalePassed = true;
        }
      );
      assert.equal(stalePassed, false);
      assert.equal(staleAfterReenableRes.statusCode, 401);
    } finally {
      await client.query("ROLLBACK");
      client.release();
    }
  });
});
