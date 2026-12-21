// Exercises request handling that never reaches the database: validation, auth guards, sanitising, 404s.
import "./helpers.js";
import test from "node:test";
import assert from "node:assert/strict";
import request from "supertest";

const { default: app } = await import("../src/app.js");
const { signToken } = await import("../src/utils/jwt.js");

test("health check", async () => {
  const res = await request(app).get("/health");
  assert.equal(res.status, 200);
  assert.equal(res.body.success, true);
});

test("register validation returns 422 with field errors", async () => {
  const res = await request(app).post("/api/auth/register").send({ email: "nope", password: "x" });
  assert.equal(res.status, 422);
  assert.equal(res.body.success, false);
  assert.ok(res.body.errors.some((e) => e.field === "email"));
  assert.ok(res.body.errors.some((e) => e.field === "name"));
});

test("NoSQL operator in login payload is rejected, not executed", async () => {
  const res = await request(app).post("/api/auth/login").send({ email: { $gt: "" }, password: "x" });
  assert.equal(res.status, 422);
});

test("protected routes require a token", async () => {
  for (const [method, path] of [["get", "/api/auth/me"], ["get", "/api/user/profile"], ["get", "/api/admin/profile"], ["post", "/api/auth/logout"]]) {
    const res = await request(app)[method](path);
    assert.equal(res.status, 401, `${method} ${path}`);
  }
});

test("garbage and wrong-audience tokens are rejected", async () => {
  const bad = await request(app).get("/api/user/profile").set("Authorization", "Bearer not-a-token");
  assert.equal(bad.status, 401);
  const adminToken = signToken("admin", { id: "507f1f77bcf86cd799439011", tokenVersion: 0 });
  const cross = await request(app).get("/api/user/profile").set("Authorization", `Bearer ${adminToken}`);
  assert.equal(cross.status, 401);
});

test("there is no public admin registration", async () => {
  const res = await request(app).post("/api/admin/register").send({ email: "a@b.co", password: "Str0ngPass" });
  assert.equal(res.status, 401); // falls behind the admin auth guard
});

test("malformed JSON gets a clean 400", async () => {
  const res = await request(app).post("/api/auth/login").set("Content-Type", "application/json").send("{bad");
  assert.equal(res.status, 400);
  assert.equal(res.body.success, false);
});

test("unknown routes return the standard error shape", async () => {
  const res = await request(app).get("/api/nope");
  assert.equal(res.status, 404);
  assert.deepEqual(Object.keys(res.body).sort(), ["errors", "message", "success"]);
});
