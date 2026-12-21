import crypto from "crypto";
import { env } from "../config/environment.js";
import { ApiKey } from "../models/ApiKey.js";
import { ApiError } from "../utils/ApiError.js";

export const API_KEY_PREFIX = "brg_live_";
const VISIBLE_CHARS = API_KEY_PREFIX.length + 4;

/**
 * Keys are 192 bits of random data, so a fast keyed hash (HMAC-SHA256 with a server-side pepper)
 * is the right tool: bcrypt-style slowness would only add latency to every API request.
 */
export const hashApiKey = (rawKey) => crypto.createHmac("sha256", env.API_KEY_PEPPER).update(rawKey).digest("hex");

export const generateRawKey = () => `${API_KEY_PREFIX}${crypto.randomBytes(24).toString("base64url")}`;

export const maskApiKey = (keyPrefix) => `${keyPrefix}${"•".repeat(16)}`;

export const describeApiKey = (apiKey) => ({
  id: apiKey._id,
  maskedKey: maskApiKey(apiKey.keyPrefix),
  status: apiKey.status,
  createdAt: apiKey.createdAt,
  expiresAt: apiKey.expiresAt,
  lastUsedAt: apiKey.lastUsedAt ?? null,
  revokedAt: apiKey.revokedAt ?? null,
  revokedReason: apiKey.revokedReason ?? null,
});

/** Revokes every active key for the user, then issues a new one. The raw key is returned once and never stored. */
export async function issueApiKey(userId, { createdBy = "system", reason = "Replaced by a new key" } = {}) {
  await ApiKey.updateMany(
    { userId, status: "active" },
    { $set: { status: "revoked", revokedAt: new Date(), revokedReason: reason } }
  );

  const rawKey = generateRawKey();
  const apiKey = await ApiKey.create({
    userId,
    keyHash: hashApiKey(rawKey),
    keyPrefix: rawKey.slice(0, VISIBLE_CHARS),
    expiresAt: new Date(Date.now() + env.API_KEY_TTL_DAYS * 24 * 60 * 60 * 1000),
    createdBy,
  });

  return { rawKey, apiKey };
}

export const expireStaleKeys = (userId) =>
  ApiKey.updateMany({ userId, status: "active", expiresAt: { $lte: new Date() } }, { $set: { status: "expired" } });

/** Scoped by owner, so one user can never revoke another's key by guessing its ID. */
export async function revokeApiKey({ keyId, userId, reason }) {
  const key = await ApiKey.findOneAndUpdate(
    { _id: keyId, userId, status: "active" },
    { $set: { status: "revoked", revokedAt: new Date(), revokedReason: reason } }
  );
  if (!key) throw ApiError.notFound("No active API key with that ID");
}
