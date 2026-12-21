import rateLimit from "express-rate-limit";
import { env } from "../config/environment.js";

// In-memory store: fine for one instance. Milestone 6 swaps in a Redis store for multi-instance deployments.
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: env.isTest ? 1000 : 20,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  handler: (_req, res) =>
    res.status(429).json({ success: false, message: "Too many attempts. Try again in a few minutes.", errors: [] }),
});
