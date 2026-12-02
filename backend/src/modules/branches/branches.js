import mongoose from "mongoose";
import { z } from "zod";
import { L, zL, zLReq, zOrder, zPhone } from "../../utils/schemas.js";
import { crudRouter } from "../../utils/crud.js";

const schema = new mongoose.Schema(
  {
    city: L(),
    main: { type: Boolean, default: false },
    address: L(),
    phones: { type: [String], default: [] },
    mapUrl: { type: String, default: "" },
    order: { type: Number, default: 0 },
    published: { type: Boolean, default: true },
  },
  { timestamps: true },
);
export const Branch = mongoose.model("Branch", schema);

const createSchema = z.object({
  city: zLReq(80),
  main: z.boolean().optional(),
  address: zL(300).optional(),
  phones: z.array(zPhone).max(6).optional(),
  mapUrl: z.union([z.literal(""), z.string().trim().url().max(500)]).optional(),
  order: zOrder.optional(),
  published: z.boolean().optional(),
});

export default crudRouter({ Model: Branch, createSchema, searchFields: ["city.ar", "city.en"] });
