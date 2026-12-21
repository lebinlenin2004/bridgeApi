import mongoose from "mongoose";
import { env } from "../config/environment.js";

// One document per API-key request. Never stores keys, headers, query strings or bodies.
const requestLogSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    apiKeyId: { type: mongoose.Schema.Types.ObjectId, ref: "ApiKey", required: true },
    keyPrefix: { type: String, required: true },
    method: { type: String, required: true },
    path: { type: String, required: true, maxlength: 300 },
    statusCode: { type: Number, required: true },
    durationMs: { type: Number, required: true, min: 0 },
    ip: String,
    userAgent: { type: String, maxlength: 200 },
    createdAt: { type: Date, default: Date.now },
  },
  { versionKey: false }
);

requestLogSchema.index({ userId: 1, createdAt: -1 });
// MongoDB deletes entries once they pass the retention period.
requestLogSchema.index({ createdAt: 1 }, { expireAfterSeconds: env.LOG_RETENTION_DAYS * 86400 });

export const RequestLog = mongoose.model("RequestLog", requestLogSchema);
