import mongoose from "mongoose";

const categorySchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 80 },
  nameKey: { type: String, required: true, unique: true },
  description: { type: String, trim: true, maxlength: 500, default: "" },
  imageUrl: { type: String, required: true, trim: true },
}, { timestamps: true });

export const Category = mongoose.model("Category", categorySchema);
