import mongoose from "mongoose";
import { L } from "../../utils/schemas.js";
import { env } from "../../config/env.js";

const fileSchema = new mongoose.Schema(
  { w: Number, h: Number, key: String, bytes: Number },
  { _id: false },
);

const mediaSchema = new mongoose.Schema(
  {
    originalName: { type: String, default: "" },
    alt: L(),
    width: Number,
    height: Number,
    bytes: Number,
    mime: { type: String, default: "image/webp" },
    blur: { type: String, default: "" }, // tiny base64 placeholder
    files: [fileSchema], // responsive variants, ascending width
  },
  { timestamps: true },
);

mediaSchema.index({ createdAt: -1 });

mediaSchema.set("toJSON", {
  virtuals: false,
  transform: (_d, ret) => {
    const files = (ret.files || []).map((f) => ({ w: f.w, h: f.h, bytes: f.bytes, url: `${env.uploadsUrl}/${f.key}` }));
    ret.files = files;
    ret.url = files.length ? files[files.length - 1].url : "";
    delete ret.__v;
    return ret;
  },
});

export const Media = mongoose.model("Media", mediaSchema);
