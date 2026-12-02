import mongoose from "mongoose";
import { z } from "zod";
import { L, mediaRef, zL, zLReq, zMedia, zOrder } from "../../utils/schemas.js";
import { crudRouter } from "../../utils/crud.js";
import { ApiError } from "../../utils/ApiError.js";

const schema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true, trim: true, lowercase: true }, // cucumber, tomato, ...
    name: L(),
    desc: L(),
    image: mediaRef(),
    badge: { type: String, default: "cucumber" }, // icon used on the card
    order: { type: Number, default: 0 },
    published: { type: Boolean, default: true },
  },
  { timestamps: true },
);
export const Crop = mongoose.model("Crop", schema);

export const BADGES = ["cucumber", "tomato", "pepper", "melon", "squash"];

const createSchema = z.object({
  key: z.string().trim().toLowerCase().regex(/^[a-z0-9-]{2,40}$/, "Lowercase letters, numbers and dashes"),
  name: zLReq(80),
  desc: zL(600).optional(),
  image: zMedia.optional(),
  badge: z.enum(BADGES).optional(),
  order: zOrder.optional(),
  published: z.boolean().optional(),
});

export default crudRouter({
  Model: Crop,
  createSchema,
  populate: ["image"],
  searchFields: ["name.ar", "name.en", "key"],
  beforeDelete: async (doc) => {
    const { Variety } = await import("../varieties/varieties.js");
    const n = await Variety.countDocuments({ crop: doc._id });
    if (n) throw new ApiError(409, `This crop still has ${n} variet${n === 1 ? "y" : "ies"}. Delete or move them first.`);
  },
});
