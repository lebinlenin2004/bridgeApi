import { z } from "zod";
import { Category } from "../models/Category.js";
import { Product } from "../models/Product.js";
import { User } from "../models/User.js";
import { UsageStatistics } from "../models/UsageStatistics.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { sendSuccess } from "../utils/response.js";

const idSchema = z.string().regex(/^[a-f\d]{24}$/i, "Invalid ID");
const imageUrl = z.string().trim().max(2048).refine(value => /^\/catalogue-images\/[a-z0-9-]+\.svg$/i.test(value) || /^\/uploads\/[a-f0-9-]+\.(png|jpg|webp)$/i.test(value) || /^https?:\/\/[^\s]+$/i.test(value), "Enter an image URL or upload an image");
const categorySchema = z.object({ name: z.string().trim().min(1).max(80), description: z.string().trim().max(500).default(""), imageUrl });
const productSchema = z.object({
  name: z.string().trim().min(1).max(120), sku: z.string().trim().min(1).max(64).transform(v => v.toUpperCase()),
  description: z.string().trim().max(2000).default(""), price: z.number().finite().nonnegative(),
  imageUrl,
  stock: z.number().int().nonnegative(), status: z.enum(["draft", "active"]), category: idSchema,
});

function parse(schema, value) {
  const result = schema.safeParse(value);
  if (!result.success) throw ApiError.badRequest("Invalid catalogue data", result.error.issues.map(i => ({ field: i.path.join("."), message: i.message })));
  return result.data;
}
function id(req) { return parse(idSchema, req.params.id); }
async function requireCategory(value) {
  if (!await Category.exists({ _id: value })) throw ApiError.badRequest("Category does not exist");
}
async function requireRecord(query) {
  const record = await query;
  if (!record) throw ApiError.notFound();
  return record;
}

export const listCategories = asyncHandler(async (_req, res) => sendSuccess(res, { data: await Category.find().sort({ name: 1 }).select("-nameKey").lean() }));
export const saveCategory = asyncHandler(async (req, res) => {
  const data = parse(categorySchema, req.body);
  data.nameKey = data.name.toLowerCase();
  const category = req.params.id
    ? await requireRecord(Category.findByIdAndUpdate(id(req), data, { new: true }))
    : await Category.create(data);
  const output = category.toObject();
  delete output.nameKey;
  return sendSuccess(res, { status: req.params.id ? 200 : 201, data: output });
});
export const deleteCategory = asyncHandler(async (req, res) => {
  const categoryId = id(req);
  if (await Product.exists({ category: categoryId })) throw ApiError.conflict("Move products out of this category before deleting it");
  await requireRecord(Category.findByIdAndDelete(categoryId));
  return sendSuccess(res, { message: "Category deleted" });
});
export const listProducts = asyncHandler(async (_req, res) => sendSuccess(res, { data: await Product.find().populate("category", "name").sort({ createdAt: -1 }).lean() }));
export const listActiveProducts = asyncHandler(async (_req, res) => sendSuccess(res, { data: await Product.find({ status: "active" }).populate("category", "name imageUrl").sort({ createdAt: -1 }).lean() }));
export const saveProduct = asyncHandler(async (req, res) => {
  const data = parse(productSchema, req.body);
  await requireCategory(data.category);
  const product = req.params.id
    ? await requireRecord(Product.findByIdAndUpdate(id(req), data, { new: true }))
    : await Product.create(data);
  return sendSuccess(res, { status: req.params.id ? 200 : 201, data: product });
});
export const deleteProduct = asyncHandler(async (req, res) => {
  await requireRecord(Product.findByIdAndDelete(id(req)));
  return sendSuccess(res, { message: "Product deleted" });
});
export const dashboard = asyncHandler(async (_req, res) => {
  const [products, activeProducts, categories, users, usage] = await Promise.all([
    Product.countDocuments(), Product.countDocuments({ status: "active" }), Category.countDocuments(), User.countDocuments(),
    UsageStatistics.aggregate([{ $group: { _id: null, total: { $sum: "$totalRequests" }, failed: { $sum: "$failedRequests" } } }]),
  ]);
  return sendSuccess(res, { data: { products, activeProducts, categories, users, requests: usage[0]?.total || 0, failed: usage[0]?.failed || 0 } });
});
export const listUsers = asyncHandler(async (_req, res) => {
  const users = await User.find().select("name email projectName techStack status apiAccessEnabled createdAt").sort({ createdAt: -1 }).lean();
  return sendSuccess(res, { data: users });
});
export const usage = asyncHandler(async (_req, res) => {
  const days = await UsageStatistics.aggregate([
    { $group: { _id: "$date", total: { $sum: "$totalRequests" }, successful: { $sum: "$successfulRequests" }, failed: { $sum: "$failedRequests" }, limited: { $sum: "$rateLimitedRequests" } } },
    { $sort: { _id: -1 } }, { $limit: 30 },
  ]);
  return sendSuccess(res, { data: days });
});
