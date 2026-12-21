import "./helpers.js";
import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import mongoose from "mongoose";

const { connectDatabase, describeConnectionError, DatabaseConnectionError } = await import("../src/config/database.js");
const { redactMongoUri, stripWrappingQuotes } = await import("../src/utils/mongoUri.js");

const run = (uri) =>
  spawnSync("node", ["-e", 'await import("./src/config/environment.js"); console.log("ENV_OK")', "--input-type=module"], {
    env: {
      PATH: process.env.PATH,
      NODE_ENV: "test",
      JWT_SECRET: "t".repeat(40),
      ADMIN_JWT_SECRET: "a".repeat(40),
      API_KEY_PEPPER: "p".repeat(40),
      ...(uri === undefined ? {} : { MONGODB_URI: uri }),
    },
    encoding: "utf8",
  });

test("rejects MONGODB_URI values that don't start with a MongoDB scheme", () => {
  for (const bad of ['mongosh "mongodb+srv://u:p@c.mongodb.net/db"', "MONGODB_URI=mongodb://x/y", "<connection-string>", "localhost:27017/db", ""]) {
    const r = run(bad);
    assert.equal(r.status, 1, `should reject: ${bad}`);
    assert.match(r.stderr, /MONGODB_URI/);
    assert.doesNotMatch(r.stdout, /ENV_OK/);
  }
});

test("reports a missing MONGODB_URI", () => {
  const r = run(undefined);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /MONGODB_URI: is missing/);
});

test("accepts mongodb:// and mongodb+srv:// URIs, with or without wrapping quotes", () => {
  for (const ok of ["mongodb://127.0.0.1:27017/db", "mongodb+srv://u:p@c.mongodb.net/db", '"mongodb://127.0.0.1:27017/db"']) {
    const r = run(ok);
    assert.equal(r.status, 0, `${ok}: ${r.stderr}`);
    assert.match(r.stdout, /ENV_OK/);
  }
});

test("credentials are never printed", () => {
  const redacted = redactMongoUri("mongodb+srv://admin:SuperSecret@c.mongodb.net/db");
  assert.ok(!redacted.includes("SuperSecret") && !redacted.includes("admin"));
  assert.equal(stripWrappingQuotes('"mongodb://a"'), "mongodb://a");
  const msg = describeConnectionError({ name: "MongooseServerSelectionError", message: "x" }, "mongodb://u:pw123@h:27017/d");
  assert.ok(!msg.includes("pw123"));
});

test("driver errors are mapped to actionable messages", () => {
  assert.match(describeConnectionError({ name: "MongoParseError", message: "Invalid scheme" }), /not a valid MongoDB connection string/);
  assert.match(describeConnectionError({ code: 18, message: "Authentication failed." }), /username or password/);
  assert.match(describeConnectionError({ message: "querySrv ENOTFOUND _mongodb._tcp.x" }), /resolve the MongoDB host/);
  assert.match(describeConnectionError({ name: "MongooseServerSelectionError", message: "connect ECONNREFUSED" }), /Couldn't reach MongoDB/);
});

test("prints 'MongoDB Connected Successfully' after connecting", async () => {
  const realConnect = mongoose.connect;
  const logs = [];
  const realLog = console.log;
  mongoose.connect = async () => mongoose;
  console.log = (...a) => logs.push(a.join(" "));
  try {
    await connectDatabase();
  } finally {
    mongoose.connect = realConnect;
    console.log = realLog;
  }
  assert.ok(logs.includes("MongoDB Connected Successfully"));
});

test("connection failure surfaces as DatabaseConnectionError with the friendly message", async () => {
  const realConnect = mongoose.connect;
  mongoose.connect = async () => {
    const e = new Error("connect ECONNREFUSED 127.0.0.1:27017");
    e.name = "MongooseServerSelectionError";
    throw e;
  };
  try {
    await assert.rejects(connectDatabase(), (err) => err instanceof DatabaseConnectionError && /Couldn't reach MongoDB/.test(err.message));
  } finally {
    mongoose.connect = realConnect;
  }
});
