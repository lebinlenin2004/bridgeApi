import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 254 },
    password: { type: String, required: true, select: false },
    projectName: { type: String, trim: true, maxlength: 80 },
    techStack: { type: String, trim: true, maxlength: 120 },
    status: { type: String, enum: ["active", "suspended"], default: "active", index: true },
    apiAccessEnabled: { type: Boolean, default: true },
    documentationSlug: { type: String, required: true, unique: true },
    tokenVersion: { type: Number, default: 0, select: false },
    lastLoginAt: Date,
    lastActivityAt: Date,
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_doc, ret) => {
        ret.id = ret._id;
        ret.role = "user";
        delete ret._id;
        delete ret.__v;
        delete ret.password;
        delete ret.tokenVersion;
        return ret;
      },
    },
  }
);

userSchema.virtual("canAuthenticate").get(function () {
  return this.status === "active";
});

export const User = mongoose.model("User", userSchema);
