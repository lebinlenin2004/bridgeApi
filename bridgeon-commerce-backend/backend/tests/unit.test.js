import "./helpers.js";
import test from "node:test";
import assert from "node:assert/strict";

const { generateRawKey, hashApiKey, maskApiKey, API_KEY_PREFIX } = await import("../src/services/apiKey.service.js");
const { signToken, verifyToken, peekAudience } = await import("../src/utils/jwt.js");
const { registerSchema, changePasswordSchema } = await import("../src/validators/auth.validator.js");

test("API keys are prefixed, unique and hashed deterministically", () => {
  const a = generateRawKey();
  const b = generateRawKey();
  assert.ok(a.startsWith(API_KEY_PREFIX));
  assert.notEqual(a, b);
  assert.equal(hashApiKey(a), hashApiKey(a));
  assert.notEqual(hashApiKey(a), hashApiKey(b));
  assert.ok(!hashApiKey(a).includes(a));
});

test("masked key never contains the secret part", () => {
  const raw = generateRawKey();
  const masked = maskApiKey(raw.slice(0, API_KEY_PREFIX.length + 4));
  assert.ok(!masked.includes(raw.slice(API_KEY_PREFIX.length + 4)));
});

test("user and admin tokens are not interchangeable", () => {
  const token = signToken("user", { id: "abc", tokenVersion: 0 });
  assert.equal(peekAudience(token), "user");
  assert.equal(verifyToken("user", token).sub, "abc");
  assert.throws(() => verifyToken("admin", token));
});

test("registration schema enforces password rules and matching confirmation", () => {
  const base = { name: "Ada Lovelace", email: "ADA@Example.com", password: "Str0ngPass", confirmPassword: "Str0ngPass", projectName: "" };
  const ok = registerSchema.safeParse(base);
  assert.ok(ok.success);
  assert.equal(ok.data.email, "ada@example.com");
  assert.equal(ok.data.projectName, undefined);
  assert.ok(!registerSchema.safeParse({ ...base, password: "weak", confirmPassword: "weak" }).success);
  assert.ok(!registerSchema.safeParse({ ...base, confirmPassword: "Different1" }).success);
});

test("change-password rejects reusing the current password", () => {
  const r = changePasswordSchema.safeParse({ currentPassword: "Str0ngPass", newPassword: "Str0ngPass", confirmPassword: "Str0ngPass" });
  assert.ok(!r.success);
});
