import { ApiKey } from "../models/ApiKey.js";
import { User } from "../models/User.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { API_KEY_PREFIX, hashApiKey } from "../services/apiKey.service.js";
import { recordRequest } from "../services/requestLog.service.js";

/** Authenticates the x-api-key header. Requests made with a recognised key are logged, even when refused. */
export const apiKeyAuth = asyncHandler(async (req, res, next) => {
  const raw = req.get("x-api-key");
  if (!raw) throw ApiError.unauthorized("Send your API key in the x-api-key header");
  const apiKey = raw.startsWith(API_KEY_PREFIX) && raw.length <= 100 ? await ApiKey.findOne({ keyHash: hashApiKey(raw) }) : null;
  if (!apiKey) throw ApiError.unauthorized("Invalid API key");

  recordRequest(req, res, apiKey);

  if (apiKey.status === "active" && apiKey.expiresAt && apiKey.expiresAt <= new Date()) {
    apiKey.status = "expired";
    await ApiKey.updateOne({ _id: apiKey._id, status: "active" }, { $set: { status: "expired" } });
  }
  if (apiKey.status !== "active") throw ApiError.unauthorized(`This API key is ${apiKey.status}`);

  const user = await User.findById(apiKey.userId);
  if (!user) throw ApiError.unauthorized("Invalid API key");
  if (user.status !== "active") throw ApiError.forbidden("Your account is suspended");
  if (!user.apiAccessEnabled) throw ApiError.forbidden("API access is disabled for this account");

  req.apiUser = user;
  req.apiKey = apiKey;
  next();
});
