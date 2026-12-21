import { asyncHandler } from "../utils/asyncHandler.js";
import { sendSuccess } from "../utils/response.js";

export const getProfile = asyncHandler(async (req, res) => {
  sendSuccess(res, { message: "Admin profile retrieved", data: { user: req.admin.toJSON() } });
});
