import mongoose from "mongoose";
import { env } from "./environment.js";
import { redactMongoUri } from "../utils/mongoUri.js";

mongoose.set("strictQuery", true);

/** Turns driver errors into a one-line explanation of what to fix. Never includes credentials. */
export function describeConnectionError(err, uri = env.MONGODB_URI) {
  const text = `${err?.name || ""} ${err?.message || ""} ${err?.reason?.message || ""}`;
  const target = redactMongoUri(uri);

  if (err?.name === "MongoParseError") {
    return `MONGODB_URI is not a valid MongoDB connection string (${err.message}). Value starts with: ${target}`;
  }
  if (err?.code === 18 || /authentication failed|bad auth/i.test(text)) {
    return "MongoDB rejected the username or password in MONGODB_URI. Check the credentials (URL-encode special characters in the password) and that the user has access to this database.";
  }
  if (/querySrv|ENOTFOUND|EAI_AGAIN/i.test(text)) {
    return `Couldn't resolve the MongoDB host in MONGODB_URI (${target}). Check the cluster hostname and your internet/DNS connection.`;
  }
  if (err?.name === "MongooseServerSelectionError" || /ECONNREFUSED|timed out|server selection/i.test(text)) {
    return `Couldn't reach MongoDB at ${target}. Make sure MongoDB is running (local) or that your IP is allowed in Atlas Network Access.`;
  }
  return `MongoDB connection failed: ${err?.message || err}`;
}

export class DatabaseConnectionError extends Error {
  constructor(message, cause) {
    super(message, { cause });
    this.name = "DatabaseConnectionError";
  }
}

export async function connectDatabase() {
  const uri = env.MONGODB_URI;
  if (!uri) throw new DatabaseConnectionError("MONGODB_URI is not set. Add it to your .env file.");

  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
  } catch (err) {
    throw new DatabaseConnectionError(describeConnectionError(err, uri), err);
  }

  // Runtime events, registered only once connected so a failed startup stays quiet.
  mongoose.connection.on("error", (err) => console.error(`MongoDB error: ${describeConnectionError(err, uri)}`));
  mongoose.connection.on("disconnected", () => console.warn("MongoDB disconnected"));

  console.log("MongoDB Connected Successfully");
  console.log(`Database: ${mongoose.connection.name}`);
}

export async function disconnectDatabase() {
  await mongoose.disconnect();
}
