import { asyncHandler } from "../utils/asyncHandler.js";
import { sendSuccess } from "../utils/response.js";
import { invalidateSessions, loginAdmin, loginUser, registerUser } from "../services/auth.service.js";

export const register = asyncHandler(async (req, res) => {
  const data = await registerUser(req.body);
  sendSuccess(res, { status: 201, message: "Registration successful. Save your API key now; it won't be shown again.", data });
});

export const login = asyncHandler(async (req, res) => {
  sendSuccess(res, { message: "Login successful", data: await loginUser(req.body) });
});

export const adminLogin = asyncHandler(async (req, res) => {
  sendSuccess(res, { message: "Login successful", data: await loginAdmin(req.body) });
});

/** Works for both user and admin tokens so the frontend can restore either session. */
export const me = asyncHandler(async (req, res) => {
  sendSuccess(res, { message: "Session retrieved", data: { user: req.auth.account.toJSON() } });
});

export const logout = asyncHandler(async (req, res) => {
  await invalidateSessions(req.auth.account);
  sendSuccess(res, { message: "Logged out" });
});

// No email provider is configured yet, so no reset email is sent. The response is identical whether or
// not the account exists, so it can't be used to discover registered emails.
export const forgotPassword = asyncHandler(async (_req, res) => {
  sendSuccess(res, { message: "If an account exists for that email, a reset link has been sent." });
});
