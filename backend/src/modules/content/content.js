import mongoose from "mongoose";
import { z } from "zod";
import { Router } from "express";
import { L, LocalizedSchema, mediaRef, zL, zMedia } from "../../utils/schemas.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { requireAuth } from "../../middleware/auth.js";
import { revalidateFrontend } from "../../utils/revalidate.js";
import { notFound } from "../../utils/ApiError.js";

export const ICONS = ["field", "sack", "barn", "chicken", "cow", "steak", "store"];

const missionItem = new mongoose.Schema({ icons: [String], label: L() }, { _id: false });
const missionGroup = new mongoose.Schema({ title: L(), items: [missionItem] }, { _id: false });
const stat = new mongoose.Schema({ value: { type: Number, default: 0 }, sinceYear: { type: Number, default: null }, suffix: { type: String, default: "" }, label: L() }, { _id: false });
const pageSeo = () => ({ title: L(), description: L() });

const schema = new mongoose.Schema(
  {
    key: { type: String, default: "main", unique: true },
    hero: { title: L(), image: mediaRef() },
    intro: { heading: L(), text: L(), statsNote: L() },
    stats: { type: [stat], default: [] },
    mission: { title: L(), text: L(), background: mediaRef(), groups: { type: [missionGroup], default: [] } },
    crops: { title: L(), allButton: L(), moreButton: L() },
    varieties: { allTitle: L() },
    partners: { title: L(), text: L() },
    branches: { title: L(), mainLabel: L() },
    news: { title: L(), allButton: L() },
    blog: { title: L(), text: L() },
    contact: { title: L(), text: L() },
    footer: { tagline: L(), copyright: L(), copyrightUrl: { type: String, default: "" } }, // copyrightUrl: optional link for the copyright line
    seo: { home: pageSeo(), blog: pageSeo() },
  },
  { timestamps: true, minimize: false },
);
schema.statics.getSingleton = async function () {
  return (await this.findOne({ key: "main" })) || this.create({ key: "main" });
};
export const Content = mongoose.model("Content", schema);

const POPULATE = ["hero.image", "mission.background"];

const sections = {
  hero: z.object({ title: zL(200), image: zMedia }).partial(),
  intro: z.object({ heading: zL(400), text: zL(1000), statsNote: zL(300) }).partial(),
  stats: z
    .array(z.object({ value: z.number().min(0).max(1e7), sinceYear: z.number().int().min(1900).max(2100).nullable().optional(), suffix: z.string().trim().max(6).optional(), label: zL(120) }))
    .max(8),
  mission: z
    .object({
      title: zL(120),
      text: zL(600),
      background: zMedia,
      groups: z
        .array(z.object({ title: zL(120), items: z.array(z.object({ icons: z.array(z.enum(ICONS)).max(3), label: zL(120) })).max(5) }))
        .max(4),
    })
    .partial(),
  crops: z.object({ title: zL(120), allButton: zL(60), moreButton: zL(60) }).partial(),
  varieties: z.object({ allTitle: zL(120) }).partial(),
  partners: z.object({ title: zL(160), text: zL(600) }).partial(),
  branches: z.object({ title: zL(120), mainLabel: zL(60) }).partial(),
  news: z.object({ title: zL(160), allButton: zL(80) }).partial(),
  blog: z.object({ title: zL(160), text: zL(600) }).partial(),
  contact: z.object({ title: zL(160), text: zL(600) }).partial(),
  footer: z.object({ tagline: zL(160), copyright: zL(200), copyrightUrl: z.union([z.literal(""), z.string().trim().url().max(300)]) }).partial(),
  seo: z
    .object({
      home: z.object({ title: zL(120), description: zL(320) }).partial(),
      blog: z.object({ title: zL(120), description: zL(320) }).partial(),
    })
    .partial(),
};

export const router = Router();
router.use(requireAuth);

router.get(
  "/",
  asyncHandler(async (_req, res) => {
    const doc = await Content.getSingleton();
    await doc.populate(POPULATE);
    res.json({ content: doc });
  }),
);

router.put(
  "/:section",
  asyncHandler(async (req, res) => {
    const schema = sections[req.params.section];
    if (!schema) throw notFound("Unknown content section");
    const data = schema.parse(req.body);
    const doc = await Content.getSingleton();
    const section = req.params.section;
    if (Array.isArray(data)) doc.set(section, data);
    else
      // merge key by key so a partial update never wipes sibling fields (e.g. hero.image)
      for (const [k, v] of Object.entries(data)) {
        if (v === undefined) continue;
        if (v && typeof v === "object" && !Array.isArray(v) && !("ar" in v || "en" in v)) {
          for (const [k2, v2] of Object.entries(v)) if (v2 !== undefined) doc.set(`${section}.${k}.${k2}`, v2);
        } else doc.set(`${section}.${k}`, v);
      }
    await doc.save();
    await doc.populate(POPULATE);
    revalidateFrontend(["site"]);
    res.json({ content: doc });
  }),
);

export default router;
export { LocalizedSchema };
