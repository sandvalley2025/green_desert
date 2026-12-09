import mongoose from "mongoose";
import { z } from "zod";
import { L, mediaRef, zId, zL, zLReq, zMedia, zSlug, slugify } from "../../utils/schemas.js";
import { crudRouter } from "../../utils/crud.js";

export const BLOCK_TYPES = ["h", "p", "li", "img", "gal", "tip"];

const blockSchema = new mongoose.Schema(
  {
    type: { type: String, enum: BLOCK_TYPES, required: true },
    text: L(),
    image: mediaRef(),
    images: [{ type: mongoose.Schema.Types.ObjectId, ref: "Media" }],
    caption: L(),
  },
  { _id: false },
);

const schema = new mongoose.Schema(
  {
    slug: { type: String, required: true, unique: true, trim: true },
    tag: L(),
    title: L(),
    excerpt: L(),
    intro: L(),
    cover: mediaRef(),
    coverPos: { type: String, default: "center" },
    readMinutes: { type: Number, default: 5 },
    blocks: { type: [blockSchema], default: [] },
    publishedAt: { type: Date, default: Date.now },
    published: { type: Boolean, default: true },
    seo: { title: L(), description: L() },
    order: { type: Number, default: 0 },
  },
  { timestamps: true },
);
schema.index({ publishedAt: -1 });
export const Article = mongoose.model("Article", schema);

const block = z.object({
  type: z.enum(BLOCK_TYPES),
  text: zL(4000).optional(),
  image: zMedia.optional(),
  images: z.array(zId).max(6).optional(),
  caption: zL(300).optional(),
});

const createSchema = z.object({
  slug: zSlug.optional(),
  tag: zL(60).optional(),
  title: zLReq(200),
  excerpt: zL(500).optional(),
  intro: zL(2000).optional(),
  cover: zMedia.optional(),
  coverPos: z.string().trim().max(40).optional(),
  readMinutes: z.number().int().min(1).max(120).optional(),
  blocks: z.array(block).max(80).optional(),
  publishedAt: z.coerce.date().optional(),
  published: z.boolean().optional(),
  seo: z.object({ title: zL(120).optional(), description: zL(320).optional() }).optional(),
});

async function uniqueSlug(base, ignoreId) {
  base = base || "article";
  let slug = base;
  let n = 1;
  while (await Article.exists({ slug, ...(ignoreId ? { _id: { $ne: ignoreId } } : {}) })) slug = `${base}-${++n}`;
  return slug;
}

export default crudRouter({
  Model: Article,
  createSchema,
  populate: ["cover", "blocks.image", "blocks.images"],
  searchFields: ["title.ar", "title.en", "slug"],
  sort: { publishedAt: -1 },
  hasOrder: false,
  tags: ["site", "articles"],
  // New article without a slug → derive it from the title; an edited slug stays unique.
  prepare: async (data, doc) => {
    if (data.slug) data.slug = await uniqueSlug(slugify(data.slug), doc?._id);
    else if (!doc) data.slug = await uniqueSlug(slugify(data.title?.en || data.title?.ar), null);
    return data;
  },
});
