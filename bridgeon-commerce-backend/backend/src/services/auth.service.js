import crypto from "crypto";
import bcrypt from "bcrypt";
import { env } from "../config/environment.js";
import { User } from "../models/User.js";
import { Admin } from "../models/Admin.js";
import { ApiKey } from "../models/ApiKey.js";
import { ApiConfiguration } from "../models/ApiConfiguration.js";
import { UsageStatistics } from "../models/UsageStatistics.js";
import { ApiError } from "../utils/ApiError.js";
import { signToken } from "../utils/jwt.js";
import { todayUTC } from "../utils/date.js";
import { describeApiKey, issueApiKey } from "./apiKey.service.js";

// Compared against when the email doesn't exist so response time doesn't reveal which emails are registered.
const DUMMY_HASH = bcrypt.hashSync("timing-safe-placeholder", env.BCRYPT_ROUNDS);
const INVALID_CREDENTIALS = "Invalid email or password";

export const hashPassword = (plain) => bcrypt.hash(plain, env.BCRYPT_ROUNDS);

async function verifyCredentials(Model, { email, password }) {
  const account = await Model.findOne({ email }).select("+password +tokenVersion");
  const ok = await bcrypt.compare(password, account?.password ?? DUMMY_HASH);
  if (!account || !ok) throw ApiError.unauthorized(INVALID_CREDENTIALS);
  if (!account.canAuthenticate) {
    throw ApiError.forbidden(Model === User ? "Your account is suspended. Contact support." : "This admin account is disabled");
  }
  return account;
}

/**
 * Registration: user -> API configuration -> usage tracking -> API key.
 * MongoDB transactions need a replica set, so on failure we remove whatever was created instead.
 */
export async function registerUser(input) {
  if (await User.exists({ email: input.email })) {
    throw ApiError.conflict("Registration failed", [{ field: "email", message: "An account with this email already exists" }]);
  }

  const password = await hashPassword(input.password);
  let user;
  try {
    user = await User.create({
      name: input.name,
      email: input.email,
      password,
      projectName: input.projectName,
      techStack: input.techStack,
      documentationSlug: crypto.randomBytes(12).toString("hex"),
      lastLoginAt: new Date(),
    });
    await ApiConfiguration.create({
      userId: user._id,
      plan: "free",
      dailyLimit: env.DEFAULT_DAILY_LIMIT,
      perMinuteLimit: env.DEFAULT_PER_MINUTE_LIMIT,
    });
    await UsageStatistics.create({ userId: user._id, date: todayUTC() });
    const { rawKey, apiKey } = await issueApiKey(user._id, { createdBy: "system", reason: "Replaced" });

    return {
      token: signToken("user", { id: user._id, tokenVersion: user.tokenVersion }),
      user: user.toJSON(),
      apiKey: rawKey, // returned exactly once
      apiKeyInfo: describeApiKey(apiKey),
    };
  } catch (err) {
    if (user) {
      await Promise.allSettled([
        User.deleteOne({ _id: user._id }),
        ApiConfiguration.deleteMany({ userId: user._id }),
        UsageStatistics.deleteMany({ userId: user._id }),
        ApiKey.deleteMany({ userId: user._id }),
      ]);
    }
    throw err;
  }
}

export async function loginUser(credentials) {
  const user = await verifyCredentials(User, credentials);
  user.lastLoginAt = new Date();
  await user.save();
  return { token: signToken("user", { id: user._id, tokenVersion: user.tokenVersion }), user: user.toJSON() };
}

export async function loginAdmin(credentials) {
  const admin = await verifyCredentials(Admin, credentials);
  admin.lastLoginAt = new Date();
  await admin.save();
  return { token: signToken("admin", { id: admin._id, tokenVersion: admin.tokenVersion }), user: admin.toJSON() };
}

/** Bumping tokenVersion invalidates every token issued before now. */
export const invalidateSessions = (account) => account.constructor.updateOne({ _id: account._id }, { $inc: { tokenVersion: 1 } });

export async function changeUserPassword(user, { currentPassword, newPassword }) {
  const withPassword = await User.findById(user._id).select("+password +tokenVersion");
  if (!(await bcrypt.compare(currentPassword, withPassword.password))) {
    throw ApiError.badRequest("Password change failed", [{ field: "currentPassword", message: "Current password is incorrect" }]);
  }
  withPassword.password = await hashPassword(newPassword);
  withPassword.tokenVersion += 1; // signs out every other session
  await withPassword.save();
  return signToken("user", { id: withPassword._id, tokenVersion: withPassword.tokenVersion });
}
