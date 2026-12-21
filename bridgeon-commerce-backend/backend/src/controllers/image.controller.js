import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { sendSuccess } from "../utils/response.js";

const directory = fileURLToPath(new URL("../public/uploads/", import.meta.url));
const formats = {
  "image/png": { extension: "png", matches: b => b.length >= 8 && b.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) },
  "image/jpeg": { extension: "jpg", matches: b => b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  "image/webp": { extension: "webp", matches: b => b.length >= 12 && b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WEBP" },
};

export const uploadImage = asyncHandler(async (req, res) => {
  const format = formats[req.get("content-type")?.split(";")[0].toLowerCase()];
  if (!format || !Buffer.isBuffer(req.body) || !format.matches(req.body)) throw ApiError.badRequest("Choose a PNG, JPEG or WebP image");
  await mkdir(directory, { recursive: true });
  const filename = `${randomUUID()}.${format.extension}`;
  await writeFile(new URL(`../public/uploads/${filename}`, import.meta.url), req.body, { flag: "wx" });
  return sendSuccess(res, { status: 201, data: { imageUrl: `/uploads/${filename}` } });
});
