import mongoose from "mongoose";

const apiConfigurationSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    plan: { type: String, enum: ["free"], default: "free" },
    dailyLimit: { type: Number, required: true, min: 1 },
    perMinuteLimit: { type: Number, required: true, min: 1 },
  },
  { timestamps: true }
);

export const ApiConfiguration = mongoose.model("ApiConfiguration", apiConfigurationSchema);
