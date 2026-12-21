import jwt from "jsonwebtoken";
import { env } from "../config/environment.js";

const ISSUER = "bridgeon-commerce-api";
const config = {
  user: { secret: env.JWT_SECRET, expiresIn: env.JWT_EXPIRES_IN },
  admin: { secret: env.ADMIN_JWT_SECRET, expiresIn: env.ADMIN_JWT_EXPIRES_IN },
};

/** audience is "user" or "admin"; each has its own secret so a token can't cross over. */
export const signToken = (audience, { id, tokenVersion }) =>
  jwt.sign({ tv: tokenVersion }, config[audience].secret, {
    algorithm: "HS256",
    subject: String(id),
    audience,
    issuer: ISSUER,
    expiresIn: config[audience].expiresIn,
  });

export const verifyToken = (audience, token) =>
  jwt.verify(token, config[audience].secret, { algorithms: ["HS256"], audience, issuer: ISSUER });

/** Reads the audience claim WITHOUT trusting it, only to pick which secret to verify with. */
export const peekAudience = (token) => {
  const aud = jwt.decode(token)?.aud;
  return aud === "user" || aud === "admin" ? aud : null;
};
