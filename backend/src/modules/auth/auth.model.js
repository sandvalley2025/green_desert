import mongoose from "mongoose";

const adminSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    name: { type: String, default: "Admin", trim: true },
    passwordHash: { type: String, required: true },
    tokenVersion: { type: Number, default: 0 },
    resetTokenHash: { type: String, default: "" },
    resetExpires: { type: Date, default: null },
    failedLogins: { type: Number, default: 0 },
    lockUntil: { type: Date, default: null },
    lastLoginAt: { type: Date, default: null },
  },
  { timestamps: true },
);

adminSchema.set("toJSON", {
  transform: (_d, ret) => {
    delete ret.passwordHash;
    delete ret.resetTokenHash;
    delete ret.resetExpires;
    delete ret.failedLogins;
    delete ret.lockUntil;
    delete ret.tokenVersion;
    delete ret.__v;
    return ret;
  },
});

export const Admin = mongoose.model("Admin", adminSchema);
