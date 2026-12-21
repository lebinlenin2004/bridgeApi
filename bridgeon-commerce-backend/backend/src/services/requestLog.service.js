import { RequestLog } from "../models/RequestLog.js";
import { UsageStatistics } from "../models/UsageStatistics.js";
import { ApiKey } from "../models/ApiKey.js";
import { User } from "../models/User.js";
import { todayUTC } from "../utils/date.js";

/** Writes the log entry and daily counters once the response has finished (or the client has gone). */
export function recordRequest(req, res, apiKey) {
  const startedAt = process.hrtime.bigint();
  // Captured now: routers rewrite req.path as the request unwinds. The query string is deliberately dropped.
  const path = req.originalUrl.split("?")[0].slice(0, 300);

  res.once("close", () => {
    const status = res.statusCode;
    const outcome = status === 429 ? "rateLimitedRequests" : status < 400 ? "successfulRequests" : "failedRequests";
    const now = new Date();

    Promise.all([
      RequestLog.create({
        userId: apiKey.userId,
        apiKeyId: apiKey._id,
        keyPrefix: apiKey.keyPrefix,
        method: req.method,
        path,
        statusCode: status,
        durationMs: Math.round(Number(process.hrtime.bigint() - startedAt) / 1e6),
        ip: req.ip,
        userAgent: req.get("user-agent")?.slice(0, 200),
      }),
      incrementUsage(apiKey.userId, { totalRequests: 1, [outcome]: 1 }),
      status < 400 && ApiKey.updateOne({ _id: apiKey._id }, { $set: { lastUsedAt: now } }),
      status < 400 && User.updateOne({ _id: apiKey.userId }, { $set: { lastActivityAt: now } }),
    ]).catch((err) => console.error(`Could not record API request: ${err.message}`)); // never affects the response
  });
}

/** Upsert that survives two requests creating the same day's row at once. */
export async function incrementUsage(userId, counters) {
  const filter = { userId, date: todayUTC() };
  const update = Object.keys(counters).length ? { $inc: counters } : { $setOnInsert: {} };
  try {
    await UsageStatistics.updateOne(filter, update, { upsert: true });
  } catch (err) {
    if (err.code !== 11000) throw err;
    await UsageStatistics.updateOne(filter, update);
  }
}
