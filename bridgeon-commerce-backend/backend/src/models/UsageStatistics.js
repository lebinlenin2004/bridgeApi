import mongoose from "mongoose";

const usageStatisticsSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    date: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ }, // UTC day
    totalRequests: { type: Number, default: 0, min: 0 },
    successfulRequests: { type: Number, default: 0, min: 0 },
    failedRequests: { type: Number, default: 0, min: 0 },
    rateLimitedRequests: { type: Number, default: 0, min: 0 },
    quotaUsed: { type: Number, default: 0, min: 0 }, // requests counted against the daily limit
  },
  { timestamps: true }
);

usageStatisticsSchema.index({ userId: 1, date: 1 }, { unique: true });

export const UsageStatistics = mongoose.model("UsageStatistics", usageStatisticsSchema);
