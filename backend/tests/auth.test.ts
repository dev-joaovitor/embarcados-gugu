import { describe, it, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { createMockDb, installMocks, startTestServer, type MockDb } from "./helpers/testEnv.js";

describe("Auth Routes", () => {
  let db: MockDb;
  let server: Awaited<ReturnType<typeof startTestServer>>["server"];
  let request: Awaited<ReturnType<typeof startTestServer>>["request"];

  before(async () => {
    const started = await startTestServer();
    server = started.server;
    request = started.request;
  });

  after(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });

  beforeEach(() => {
    db = createMockDb();
    installMocks(db);
  });

  it("rejects registration with missing fields or invalid email/password", async () => {
    const missing = await request("/api/auth/register", {
      method: "POST",
      body: { name: "Ana", email: "" },
    });
    assert.equal(missing.status, 400);

    const badEmail = await request("/api/auth/register", {
      method: "POST",
      body: { name: "Ana", email: "not-an-email", password: "password123" },
    });
    assert.equal(badEmail.status, 400);
    assert.match(badEmail.body.error, /e-mail/i);

    const shortPassword = await request("/api/auth/register", {
      method: "POST",
      body: { name: "Ana", email: "ana@example.com", password: "123" },
    });
    assert.equal(shortPassword.status, 400);
    assert.match(shortPassword.body.error, /6 caracteres/i);
  });

  it("normalizes email on register and rejects case-insensitive duplicates", async () => {
    const created = await request("/api/auth/register", {
      method: "POST",
      body: { name: "  Maria Silva  ", email: "  Maria@Gugu.DEV ", password: "password123" },
    });
    assert.equal(created.status, 201);

    const saved = db.users.find((u) => u.email === "maria@gugu.dev");
    assert.ok(saved);
    assert.equal(saved.name, "Maria Silva");
    assert.equal(saved.status, "PENDING");

    const duplicate = await request("/api/auth/register", {
      method: "POST",
      body: { name: "Outra", email: "MARIA@gugu.dev", password: "password123" },
    });
    assert.equal(duplicate.status, 409);
  });

  it("blocks login for PENDING and REJECTED users, and allows APPROVED users with normalized email", async () => {
    const pending = await request("/api/auth/login", {
      method: "POST",
      body: { email: "pendente@gugu.dev", password: "secret123" },
    });
    assert.equal(pending.status, 403);

    const rejected = await request("/api/auth/login", {
      method: "POST",
      body: { email: "recusado@gugu.dev", password: "secret123" },
    });
    assert.equal(rejected.status, 403);

    const ok = await request("/api/auth/login", {
      method: "POST",
      body: { email: "  CLIENTE@GUGU.DEV ", password: "secret123" },
    });
    assert.equal(ok.status, 200);
    assert.equal(ok.body.user.email, "cliente@gugu.dev");
    assert.ok(ok.setCookie?.includes("sessionId="));
  });

  it("returns current user on /me and clears session on /logout", async () => {
    const anon = await request("/api/auth/me");
    assert.equal(anon.status, 200);
    assert.equal(anon.body.user, null);

    const authed = await request("/api/auth/me", { cookie: "sessionId=session-customer" });
    assert.equal(authed.status, 200);
    assert.equal(authed.body.user.id, "user-customer");

    const logout = await request("/api/auth/logout", {
      method: "POST",
      cookie: "sessionId=session-customer",
    });
    assert.equal(logout.status, 200);

    const afterLogout = await request("/api/auth/me", { cookie: "sessionId=session-customer" });
    assert.equal(afterLogout.body.user, null);
  });
});

describe("Auth Routes - change password", () => {
  let db: MockDb;
  let server: Awaited<ReturnType<typeof startTestServer>>["server"];
  let request: Awaited<ReturnType<typeof startTestServer>>["request"];

  before(async () => {
    const started = await startTestServer();
    server = started.server;
    request = started.request;
  });

  after(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });

  beforeEach(() => {
    db = createMockDb();
    installMocks(db);
  });

  it("requires authentication, the correct current password and a valid new one", async () => {
    const anon = await request("/api/auth/change-password", { method: "POST", body: {} });
    assert.equal(anon.status, 401);

    const cookie = "sessionId=session-customer";
    const wrong = await request("/api/auth/change-password", {
      method: "POST", cookie, body: { currentPassword: "errada", newPassword: "novasenha1" },
    });
    assert.equal(wrong.status, 401);

    const short = await request("/api/auth/change-password", {
      method: "POST", cookie, body: { currentPassword: "secret123", newPassword: "123" },
    });
    assert.equal(short.status, 400);
  });

  it("changes the password and revokes the user's other sessions", async () => {
    db.sessions.push({ id: "session-other", userId: "user-customer", expiresAt: new Date(Date.now() + 1e7), createdAt: new Date() });

    const res = await request("/api/auth/change-password", {
      method: "POST", cookie: "sessionId=session-customer",
      body: { currentPassword: "secret123", newPassword: "novasenha1" },
    });
    assert.equal(res.status, 200);
    assert.ok(db.sessions.some((s) => s.id === "session-customer"));
    assert.ok(!db.sessions.some((s) => s.id === "session-other"));
    assert.ok(db.sessions.some((s) => s.id === "session-admin"));

    const login = await request("/api/auth/login", { method: "POST", body: { email: "cliente@gugu.dev", password: "novasenha1" } });
    assert.equal(login.status, 200);
  });
});
