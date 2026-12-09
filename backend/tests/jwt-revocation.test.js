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
const userModel = require("../modules/users/user.model");
const authMiddleware = require("../middleware/auth.middleware");
const {
  JWT_ALGORITHM,
  getJwtSecret,
  validateJwtClaims,
} = require("../config/jwt");

const buildMockRes = () => {
  const res = {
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
  };
  return res;
};

const signToken = (payload, options = {}) =>
  jwt.sign(payload, getJwtSecret(), {
    algorithm: JWT_ALGORITHM,
    expiresIn: "15m",
    ...options,
  });

const httpGet = (port, path, headers = {}) =>
  new Promise((resolve, reject) => {
    const req = http.request(
      { host: "127.0.0.1", port, method: "GET", path, headers },
      (res) => {
        let data = "";
        res.on("data", (chunk) => (data += chunk));
        res.on("end", () => resolve({ status: res.statusCode, body: data }));
      }
    );
    req.on("error", reject);
    req.end();
  });

test.describe("JWT claims & login tokenVersion issuance", () => {
  test("validateJwtClaims requires positive integer tokenVersion", () => {
    const base = {
      userId: 1,
      companyId: 1,
      role: "Admin",
      tokenVersion: 1,
      exp: Math.floor(Date.now() / 1000) + 300,
    };

    assert.equal(validateJwtClaims(base), true);
    assert.equal(validateJwtClaims({ ...base, tokenVersion: undefined }), false);
    assert.equal(validateJwtClaims({ ...base, tokenVersion: 0 }), false);
    assert.equal(validateJwtClaims({ ...base, tokenVersion: -1 }), false);
    assert.equal(validateJwtClaims({ ...base, tokenVersion: 1.5 }), false);
    assert.equal(validateJwtClaims({ ...base, tokenVersion: "1" }), false);
  });

  test("loginUser signs HS256 JWT containing user tokenVersion", async (t) => {
    const syntheticHash = await bcrypt.hash("SyntheticOnlyCheck#99", 4);
    t.mock.method(pool, "query", async () => ({
      rows: [
        {
          id: 42,
          company_id: 7,
          employee_id: null,
          name: "Test User",
          email: "synthetic-login@example.invalid",
          password_hash: syntheticHash,
          role: "Admin",
          status: "Active",
          token_version: 3,
        },
      ],
    }));

    const result = await userModel.loginUser(
      "synthetic-login@example.invalid",
      "SyntheticOnlyCheck#99"
    );
    assert.ok(result);
    assert.ok(result.token);

    const decoded = jwt.verify(result.token, getJwtSecret(), {
      algorithms: [JWT_ALGORITHM],
    });
    assert.equal(decoded.userId, 42);
    assert.equal(decoded.companyId, 7);
    assert.equal(decoded.role, "Admin");
    assert.equal(decoded.tokenVersion, 3);
    assert.equal(validateJwtClaims(decoded), true);
  });
});

test.describe("authMiddleware immediate revocation enforcement", () => {
  test("allows active user with matching company_id, role, and token_version", async (t) => {
    t.mock.method(pool, "query", async () => ({
      rows: [
        {
          id: 10,
          company_id: 2,
          role: "Manager",
          status: "Active",
          token_version: 2,
        },
      ],
    }));

    const token = signToken({
      userId: 10,
      companyId: 2,
      role: "Manager",
      tokenVersion: 2,
    });
    const req = { headers: { authorization: `Bearer ${token}` } };
    const res = buildMockRes();
    let nextCalled = false;

    await authMiddleware(req, res, () => {
      nextCalled = true;
    });

    assert.equal(nextCalled, true);
    assert.equal(res.statusCode, null);
    assert.deepEqual(
      {
        userId: req.user.userId,
        companyId: req.user.companyId,
        role: req.user.role,
        tokenVersion: req.user.tokenVersion,
      },
      {
        userId: 10,
        companyId: 2,
        role: "Manager",
        tokenVersion: 2,
      }
    );
  });

  test("returns 403 for inactive user even with valid signature", async (t) => {
    t.mock.method(pool, "query", async () => ({
      rows: [
        {
          id: 10,
          company_id: 2,
          role: "Admin",
          status: "Inactive",
          token_version: 1,
        },
      ],
    }));

    const token = signToken({
      userId: 10,
      companyId: 2,
      role: "Admin",
      tokenVersion: 1,
    });
    const req = { headers: { authorization: `Bearer ${token}` } };
    const res = buildMockRes();
    let nextCalled = false;

    await authMiddleware(req, res, () => {
      nextCalled = true;
    });

    assert.equal(nextCalled, false);
    assert.equal(res.statusCode, 403);
  });

  test("returns 401 for deleted user", async (t) => {
    t.mock.method(pool, "query", async () => ({ rows: [] }));

    const token = signToken({
      userId: 999999,
      companyId: 2,
      role: "Admin",
      tokenVersion: 1,
    });
    const req = { headers: { authorization: `Bearer ${token}` } };
    const res = buildMockRes();
    let nextCalled = false;

    await authMiddleware(req, res, () => {
      nextCalled = true;
    });

    assert.equal(nextCalled, false);
    assert.equal(res.statusCode, 401);
  });

  test("returns 401 when user role changed in database", async (t) => {
    t.mock.method(pool, "query", async () => ({
      rows: [
        {
          id: 10,
          company_id: 2,
          role: "Employee",
          status: "Active",
          token_version: 1,
        },
      ],
    }));

    const staleRoleToken = signToken({
      userId: 10,
      companyId: 2,
      role: "Admin",
      tokenVersion: 1,
    });
    const req = { headers: { authorization: `Bearer ${staleRoleToken}` } };
    const res = buildMockRes();
    let nextCalled = false;

    await authMiddleware(req, res, () => {
      nextCalled = true;
    });

    assert.equal(nextCalled, false);
    assert.equal(res.statusCode, 401);
  });

  test("returns 401 when user company_id changed in database", async (t) => {
    t.mock.method(pool, "query", async () => ({
      rows: [
        {
          id: 10,
          company_id: 99,
          role: "Admin",
          status: "Active",
          token_version: 1,
        },
      ],
    }));

    const staleCompanyToken = signToken({
      userId: 10,
      companyId: 2,
      role: "Admin",
      tokenVersion: 1,
    });
    const req = { headers: { authorization: `Bearer ${staleCompanyToken}` } };
    const res = buildMockRes();
    let nextCalled = false;

    await authMiddleware(req, res, () => {
      nextCalled = true;
    });

    assert.equal(nextCalled, false);
    assert.equal(res.statusCode, 401);
  });

  test("returns 401 when token_version was bumped (revoked token)", async (t) => {
    t.mock.method(pool, "query", async () => ({
      rows: [
        {
          id: 10,
          company_id: 2,
          role: "Admin",
          status: "Active",
          token_version: 4,
        },
      ],
    }));

    const revokedToken = signToken({
      userId: 10,
      companyId: 2,
      role: "Admin",
      tokenVersion: 3,
    });
    const req = { headers: { authorization: `Bearer ${revokedToken}` } };
    const res = buildMockRes();
    let nextCalled = false;

    await authMiddleware(req, res, () => {
      nextCalled = true;
    });

    assert.equal(nextCalled, false);
    assert.equal(res.statusCode, 401);
  });

  test("rejects tokens missing tokenVersion claim with 401 before DB check", async (t) => {
    const querySpy = t.mock.method(pool, "query", async () => {
      throw new Error("DB should not be queried for invalid claims");
    });

    const legacyToken = signToken({
      userId: 10,
      companyId: 2,
      role: "Admin",
    });
    const req = { headers: { authorization: `Bearer ${legacyToken}` } };
    const res = buildMockRes();
    let nextCalled = false;

    await authMiddleware(req, res, () => {
      nextCalled = true;
    });

    assert.equal(nextCalled, false);
    assert.equal(res.statusCode, 401);
    assert.equal(querySpy.mock.callCount(), 0);
  });

  test("fails closed with 500 on database errors and never calls next", async (t) => {
    t.mock.method(pool, "query", async () => {
      throw new Error("Simulated DB connection failure");
    });

    const token = signToken({
      userId: 10,
      companyId: 2,
      role: "Admin",
      tokenVersion: 1,
    });
    const req = { headers: { authorization: `Bearer ${token}` } };
    const res = buildMockRes();
    let nextCalled = false;

    await authMiddleware(req, res, () => {
      nextCalled = true;
    });

    assert.equal(nextCalled, false);
    assert.equal(res.statusCode, 500);
  });
});

test.describe("Read-only live PostgreSQL & HTTP integration checks", () => {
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

  test("live active user passes, stale/revoked/deleted fail with 401, and DB rows stay unchanged", async () => {
    const beforeRes = await pool.query(
      "SELECT COUNT(*)::int AS user_count FROM public.users"
    );

    const activeAdminRes = await pool.query(
      `SELECT id, company_id, role, token_version
       FROM public.users
       WHERE status = 'Active' AND role = 'Admin'
       LIMIT 1`
    );
    const activeUser = activeAdminRes.rows[0];
    assert.ok(activeUser, "Expected an active Admin user in database");

    const validToken = signToken({
      userId: activeUser.id,
      companyId: activeUser.company_id,
      role: activeUser.role,
      tokenVersion: activeUser.token_version,
    });
    const okDash = await httpGet(port, "/dashboard", {
      Authorization: `Bearer ${validToken}`,
    });
    assert.equal(okDash.status, 200);

    const revokedToken = signToken({
      userId: activeUser.id,
      companyId: activeUser.company_id,
      role: activeUser.role,
      tokenVersion: activeUser.token_version + 1,
    });
    const revokedDash = await httpGet(port, "/dashboard", {
      Authorization: `Bearer ${revokedToken}`,
    });
    assert.equal(revokedDash.status, 401);

    const staleRoleToken = signToken({
      userId: activeUser.id,
      companyId: activeUser.company_id,
      role: "Manager",
      tokenVersion: activeUser.token_version,
    });
    const staleRoleDash = await httpGet(port, "/dashboard", {
      Authorization: `Bearer ${staleRoleToken}`,
    });
    assert.equal(staleRoleDash.status, 401);

    const deletedUserToken = signToken({
      userId: 999999999,
      companyId: activeUser.company_id,
      role: "Admin",
      tokenVersion: 1,
    });
    const deletedDash = await httpGet(port, "/dashboard", {
      Authorization: `Bearer ${deletedUserToken}`,
    });
    assert.equal(deletedDash.status, 401);

    const afterRes = await pool.query(
      "SELECT COUNT(*)::int AS user_count FROM public.users"
    );
    assert.equal(afterRes.rows[0].user_count, beforeRes.rows[0].user_count);
  });
});
