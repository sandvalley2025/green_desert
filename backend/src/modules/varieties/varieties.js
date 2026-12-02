import mongoose from "mongoose";
import { z } from "zod";
import { L, LocalizedSchema, mediaRef, zId, zL, zLReq, zMedia, zOrder } from "../../utils/schemas.js";
import { crudRouter } from "../../utils/crud.js";

const schema = new mongoose.Schema(
  {
    crop: { type: mongoose.Schema.Types.ObjectId, ref: "Crop", required: true, index: true },
    name: L(),
    company: { type: String, default: "", trim: true },
    color: L(),
    badge: L(), // e.g. "New"
    note: L(),
    traits: { type: [LocalizedSchema], default: [] },
    desc: L(),
    season: L(),
    image: mediaRef(),
    order: { type: Number, default: 0 },
    published: { type: Boolean, default: true },
  },
  { timestamps: true },
);
export const Variety = mongoose.model("Variety", schema);

const createSchema = z.object({
  crop: zId,
  name: zLReq(120),
  company: z.string().trim().max(120).optional(),
  color: zL(60).optional(),
  badge: zL(40).optional(),
  note: zL(160).optional(),
  traits: z.array(zL(80)).max(8).optional(),
  desc: zL(1200).optional(),
  season: zL(300).optional(),
  image: zMedia.optional(),
  order: zOrder.optional(),
  published: z.boolean().optional(),
});

export default crudRouter({
  Model: Variety,
  createSchema,
  populate: ["image", { path: "crop", select: "key name" }],
  searchFields: ["name.ar", "name.en", "company"],
  filters: { crop: (v) => (/^[a-f\d]{24}$/i.test(v) ? { crop: v } : {}) },
});
