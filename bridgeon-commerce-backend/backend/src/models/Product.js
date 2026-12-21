import mongoose from "mongoose";

const productSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 120 },
  sku: { type: String, required: true, unique: true, uppercase: true, trim: true, maxlength: 64 },
  description: { type: String, trim: true, maxlength: 2000, default: "" },
  imageUrl: { type: String, required: true, trim: true },
  price: { type: Number, required: true, min: 0 },
  stock: { type: Number, required: true, min: 0, default: 0 },
  status: { type: String, enum: ["draft", "active"], default: "draft" },
  category: { type: mongoose.Schema.Types.ObjectId, ref: "Category", required: true, index: true },
}, { timestamps: true });

export const Product = mongoose.model("Product", productSchema);
