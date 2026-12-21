import { ApiConfiguration } from "../models/ApiConfiguration.js";
import { UsageStatistics } from "../models/UsageStatistics.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { todayUTC } from "../utils/date.js";
import { env } from "../config/environment.js";
import { incrementUsage } from "../services/requestLog.service.js";

// Per-minute windows live in memory: correct for one server instance; use a shared store (e.g. Redis) for more.
const windows = new Map();
setInterval(() => {
  const now = Date.now();
  for (const [key, w] of windows) if (w.resetAt <= now) windows.delete(key);
}, 60_000).unref();

/** Enforces the user's per-minute and daily limits. Must run after apiKeyAuth. */
export const apiQuota = asyncHandler(async (req, res, next) => {
  const userId = req.apiUser._id;
  const config = await ApiConfiguration.findOne({ userId }).lean();
  const perMinute = config?.perMinuteLimit ?? env.DEFAULT_PER_MINUTE_LIMIT;
  const daily = config?.dailyLimit ?? env.DEFAULT_DAILY_LIMIT;

  const now = Date.now();
  const key = String(userId); // per user, so regenerating a key doesn't reset the limit
  let window = windows.get(key);
  if (!window || window.resetAt <= now) windows.set(key, (window = { count: 0, resetAt: now + 60_000 }));
  if (window.count >= perMinute) {
    res.set("Retry-After", String(Math.ceil((window.resetAt - now) / 1000)));
    throw ApiError.tooMany("Per-minute rate limit reached");
  }
  window.count += 1;

  // Atomic reservation, so concurrent requests can't overshoot the daily limit.
  await incrementUsage(userId, {});
  const usage = await UsageStatistics.findOneAndUpdate(
    { userId, date: todayUTC(), $or: [{ quotaUsed: { $lt: daily } }, { quotaUsed: { $exists: false } }] },
    { $inc: { quotaUsed: 1 } },
    { new: true }
  );
  if (!usage) {
    const midnight = new Date().setUTCHours(24, 0, 0, 0);
    res.set("Retry-After", String(Math.ceil((midnight - now) / 1000)));
    throw ApiError.tooMany("Daily request limit reached");
  }

  res.set({ "X-RateLimit-Limit-Day": String(daily), "X-RateLimit-Remaining-Day": String(Math.max(0, daily - usage.quotaUsed)) });
  next();
});
