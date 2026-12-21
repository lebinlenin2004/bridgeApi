import { asyncHandler } from "../utils/asyncHandler.js";
import { sendSuccess } from "../utils/response.js";
import { changeUserPassword } from "../services/auth.service.js";

export const getProfile = asyncHandler(async (req, res) => {
  sendSuccess(res, { message: "Profile retrieved", data: { user: req.user.toJSON() } });
});

export const updateProfile = asyncHandler(async (req, res) => {
  // Only whitelisted fields reach here (validator strips the rest); a user can only edit their own record.
  const { name, projectName, techStack } = req.body;
  if (name !== undefined) req.user.name = name;
  if (projectName !== undefined) req.user.projectName = projectName || undefined;
  if (techStack !== undefined) req.user.techStack = techStack || undefined;
  await req.user.save();
  sendSuccess(res, { message: "Profile updated", data: { user: req.user.toJSON() } });
});

export const changePassword = asyncHandler(async (req, res) => {
  const token = await changeUserPassword(req.user, req.body);
  sendSuccess(res, { message: "Password changed. Other sessions have been signed out.", data: { token } });
});
