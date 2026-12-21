// Full flows against a real MongoDB. Skipped unless E2E_MONGODB_URI is set. THE DATABASE IS DROPPED.
import test from "node:test";
import assert from "node:assert/strict";
import { rm } from "node:fs/promises";

const uri = process.env.E2E_MONGODB_URI;
if (uri) process.env.MONGODB_URI = uri;
await import("./helpers.js");

test("end to end", { skip: !uri && "set E2E_MONGODB_URI to run" }, async (t) => {
  const { default: request } = await import("supertest");
  const { default: mongoose } = await import("mongoose");
  const { default: app } = await import("../src/app.js");
  const { Admin } = await import("../src/models/Admin.js");
  const { ApiKey } = await import("../src/models/ApiKey.js");
  const { ApiConfiguration } = await import("../src/models/ApiConfiguration.js");
  const { RequestLog } = await import("../src/models/RequestLog.js");
  const { hashPassword } = await import("../src/services/auth.service.js");

  await mongoose.connect(uri);
  await mongoose.connection.dropDatabase();
  await Promise.all(Object.values(mongoose.models).map((m) => m.init()));
  const uploaded = [];
  t.after(async () => {
    await Promise.all(uploaded.map((u) => rm(new URL(`../src/public${u}`, import.meta.url), { force: true })));
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });

  const bearer = (token) => ({ Authorization: `Bearer ${token}` });
  const password = "Str0ngPass";
  await Admin.create({ name: "Admin", email: "admin@test.io", password: await hashPassword(password) });
  const admin = bearer((await request(app).post("/api/admin/login").send({ email: "admin@test.io", password })).body.data.token);

  const register = async (email) =>
    (await request(app).post("/api/auth/register").send({ name: "Dev User", email, password, confirmPassword: password }).expect(201)).body.data;
  const dev = await register("dev@test.io");
  const other = await register("other@test.io");
  let token = bearer(dev.token);
  let key = dev.apiKey;
  const call = (k = key, path = "/api/products") => request(app).get(path).set("x-api-key", k);
  // Logging happens after the response is sent.
  const logged = async (count) => {
    for (let i = 0; i < 100 && (await RequestLog.countDocuments()) < count; i++) await new Promise((r) => setTimeout(r, 20));
    await new Promise((r) => setTimeout(r, 100));
    assert.equal(await RequestLog.countDocuments(), count);
  };

  await t.test("image upload, served back, used by a product", async () => {
    const png = Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), Buffer.alloc(20)]);
    const up = await request(app).post("/api/admin/images").set(admin).set("Content-Type", "image/png").send(png).expect(201);
    const { imageUrl } = up.body.data;
    uploaded.push(imageUrl);
    const served = await request(app).get(imageUrl).expect(200);
    assert.deepEqual(served.body, png);
    await request(app).post("/api/admin/images").set(admin).set("Content-Type", "image/png").send(Buffer.from("<script>")).expect(400);
    await request(app).post("/api/admin/images").set(admin).set("Content-Type", "image/png").send(Buffer.alloc(5 * 1024 * 1024 + 1)).expect(413);
    await request(app).post("/api/admin/images").set(token).set("Content-Type", "image/png").send(png).expect(401);
    const category = (await request(app).post("/api/admin/categories").set(admin).send({ name: "Tools", imageUrl }).expect(201)).body.data;
    const base = { imageUrl, price: 5, stock: 1, category: category._id };
    await request(app).post("/api/admin/products").set(admin).send({ ...base, name: "Live", sku: "a1", status: "active" }).expect(201);
    await request(app).post("/api/admin/products").set(admin).send({ ...base, name: "Hidden", sku: "a2", status: "draft" }).expect(201);
  });

  await t.test("API key access and request logging", async () => {
    const res = await call(key, "/api/products?secret=1").expect(200);
    assert.deepEqual(res.body.data.map((p) => p.name), ["Live"]);
    await call(key, "/api/categories").expect(200);
    await request(app).get("/api/products").expect(401);
    await call("brg_live_nope").expect(401);
    await logged(2);
    const logs = (await request(app).get("/api/user/logs?limit=1").set(token).expect(200)).body;
    assert.equal(logs.pagination.total, 2);
    assert.equal(logs.data.length, 1);
    assert.ok(!JSON.stringify(await RequestLog.find().lean()).includes("secret"));
    assert.equal((await request(app).get("/api/user/logs").set(bearer(other.token))).body.pagination.total, 0);
    const usage = (await request(app).get("/api/user/usage").set(token)).body.data[0];
    assert.equal(usage.totalRequests, 2);
    assert.equal(usage.successfulRequests, 2);
  });

  await t.test("regenerate, revoke and expire keys", async () => {
    const next = (await request(app).post("/api/user/api-keys").set(token).expect(201)).body.data;
    await call().expect(401);
    key = next.apiKey;
    await call().expect(200);
    const list = await request(app).get("/api/user/api-keys").set(token).expect(200);
    assert.equal(list.body.data.keys.filter((k) => k.status === "active").length, 1);
    assert.ok(!list.text.includes(key) && !list.text.includes("keyHash"));
    // Another user can't revoke it.
    await request(app).delete(`/api/user/api-keys/${next.apiKeyInfo.id}`).set(bearer(other.token)).expect(404);
    await request(app).delete(`/api/user/api-keys/${next.apiKeyInfo.id}`).set(token).expect(200);
    await call().expect(401);
    key = (await request(app).post("/api/user/api-keys").set(token).expect(201)).body.data.apiKey;
    await ApiKey.updateOne({ userId: dev.user.id, status: "active" }, { expiresAt: new Date(Date.now() - 1000) });
    assert.match((await call().expect(401)).body.message, /expired/);
    key = (await request(app).post("/api/user/api-keys").set(token).expect(201)).body.data.apiKey;
    await Promise.all(Array.from({ length: 5 }, () => request(app).post("/api/user/api-keys").set(bearer(other.token))));
    assert.equal(await ApiKey.countDocuments({ userId: other.user.id, status: "active" }), 1);
  });

  await t.test("suspend, reactivate and disable API access", async () => {
    const url = `/api/admin/users/${dev.user.id}/status`;
    await request(app).patch(url).set(token).send({ status: "suspended" }).expect(401);
    await request(app).patch(url).set(admin).send({ status: "banana" }).expect(422);
    await request(app).patch(url).set(admin).send({ status: "suspended" }).expect(200);
    await call().expect(403);
    await request(app).get("/api/user/profile").set(token).expect(401);
    await request(app).post("/api/auth/login").send({ email: "dev@test.io", password }).expect(403);
    await request(app).patch(url).set(admin).send({ status: "active" }).expect(200);
    await request(app).get("/api/user/profile").set(token).expect(401); // old session stays dead
    token = bearer((await request(app).post("/api/auth/login").send({ email: "dev@test.io", password }).expect(200)).body.data.token);
    await call().expect(200);
    await request(app).patch(url).set(admin).send({ apiAccessEnabled: false }).expect(200);
    await call().expect(403);
    await request(app).post("/api/user/api-keys").set(token).expect(403);
    await request(app).patch(url).set(admin).send({ apiAccessEnabled: true }).expect(200);
    const detail = (await request(app).get(`/api/admin/users/${dev.user.id}`).set(admin).expect(200)).body.data;
    const active = detail.keys.find((k) => k.status === "active");
    await request(app).post(`/api/admin/users/${dev.user.id}/api-keys/${active.id}/revoke`).set(admin).expect(200);
    await call().expect(401);
  });

  await t.test("daily and per-minute limits, including concurrent requests", async () => {
    const user = await register("limit@test.io");
    await ApiConfiguration.updateOne({ userId: user.user.id }, { dailyLimit: 3 });
    const statuses = (await Promise.all(Array.from({ length: 8 }, () => call(user.apiKey)))).map((r) => r.status);
    assert.equal(statuses.filter((s) => s === 200).length, 3);
    assert.equal(statuses.filter((s) => s === 429).length, 5);
    const minute = await register("minute@test.io");
    await ApiConfiguration.updateOne({ userId: minute.user.id }, { perMinuteLimit: 2 });
    await call(minute.apiKey).expect(200);
    await call(minute.apiKey).expect(200);
    const blocked = await call(minute.apiKey).expect(429);
    assert.ok(Number(blocked.headers["retry-after"]) > 0);
    await new Promise((r) => setTimeout(r, 500));
    const all = (await request(app).get("/api/admin/logs?outcome=limited").set(admin).expect(200)).body;
    assert.equal(all.pagination.total, 6);
    const usage = (await request(app).get("/api/user/usage").set(bearer(user.token))).body.data[0];
    assert.deepEqual([usage.totalRequests, usage.successfulRequests, usage.rateLimitedRequests], [8, 3, 5]);
  });
});
