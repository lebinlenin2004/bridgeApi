import mongoose from "mongoose";

const apiKeySchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    keyHash: { type: String, required: true, unique: true, select: false }, // HMAC-SHA256, never the plaintext
    keyPrefix: { type: String, required: true }, // short visible prefix used to show a masked key
    status: { type: String, enum: ["active", "revoked", "expired"], default: "active" },
    expiresAt: { type: Date },
    lastUsedAt: Date,
    revokedAt: Date,
    revokedReason: { type: String, maxlength: 200 },
    createdBy: { type: String, enum: ["user", "admin", "system"], default: "system" },
  },
  { timestamps: true }
);

apiKeySchema.index({ userId: 1, status: 1 });

export const ApiKey = mongoose.model("ApiKey", apiKeySchema);
