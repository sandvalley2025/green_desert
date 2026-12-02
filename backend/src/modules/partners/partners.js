import mongoose from "mongoose";
import { z } from "zod";
import { mediaRef, zMedia, zOrder } from "../../utils/schemas.js";
import { crudRouter } from "../../utils/crud.js";

const schema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    logo: mediaRef(),
    logoHeight: { type: Number, default: 120 }, // px, as in the reference design
    url: { type: String, default: "" },
    order: { type: Number, default: 0 },
    published: { type: Boolean, default: true },
  },
  { timestamps: true },
);
export const Partner = mongoose.model("Partner", schema);

const createSchema = z.object({
  name: z.string().trim().min(1).max(120),
  logo: zMedia.optional(),
  logoHeight: z.number().int().min(24).max(240).optional(),
  url: z.union([z.literal(""), z.string().trim().url().max(300)]).optional(),
  order: zOrder.optional(),
  published: z.boolean().optional(),
});

export default crudRouter({ Model: Partner, createSchema, populate: ["logo"], searchFields: ["name"] });
