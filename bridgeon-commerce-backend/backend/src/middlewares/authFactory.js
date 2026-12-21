import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { verifyToken, peekAudience } from "../utils/jwt.js";
import { User } from "../models/User.js";
import { Admin } from "../models/Admin.js";

const models = { user: User, admin: Admin };

export const extractBearer = (req) => {
  const [scheme, token] = (req.headers.authorization || "").split(" ");
  return scheme?.toLowerCase() === "bearer" && token ? token : null;
};

export async function authenticate(token, audience) {
  let payload;
  try {
    payload = verifyToken(audience, token);
  } catch {
    throw ApiError.unauthorized("Invalid or expired token");
  }
  const account = await models[audience].findById(payload.sub).select("+tokenVersion");
  // tokenVersion mismatch = logged out or password changed since this token was issued.
  if (!account || account.tokenVersion !== payload.tv) throw ApiError.unauthorized("Session is no longer valid. Please log in again.");
  if (!account.canAuthenticate) throw ApiError.forbidden("This account is disabled");
  return account;
}

/** Requires a valid token for exactly one audience. */
export const requireAuth = (audience) =>
  asyncHandler(async (req, _res, next) => {
    const token = extractBearer(req);
    if (!token) throw ApiError.unauthorized();
    const account = await authenticate(token, audience);
    req.auth = { audience, account };
    req[audience] = account;
    next();
  });

/** Accepts either a user or an admin token (used by /auth/me and /auth/logout). */
export const requireSession = asyncHandler(async (req, _res, next) => {
  const token = extractBearer(req);
  if (!token) throw ApiError.unauthorized();
  const audience = peekAudience(token);
  if (!audience) throw ApiError.unauthorized("Invalid or expired token");
  const account = await authenticate(token, audience);
  req.auth = { audience, account };
  req[audience] = account;
  next();
});
