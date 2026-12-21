import { UsageStatistics } from "../models/UsageStatistics.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { sendSuccess } from "../utils/response.js";

export const getDailyUsage = asyncHandler(async (req, res) => {
  const start = new Date();
  start.setUTCDate(start.getUTCDate() - 29);
  const rows = await UsageStatistics.find({ userId: req.user._id, date: { $gte: start.toISOString().slice(0, 10) } })
    .select("date totalRequests successfulRequests failedRequests rateLimitedRequests -_id")
    .sort({ date: -1 }).limit(30).lean();
  return sendSuccess(res, { data: rows });
});
