import { Router } from "express";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { notFound } from "../../utils/ApiError.js";
import { Settings } from "../settings/settings.model.js";
import { Content } from "../content/content.js";
import { Crop } from "../crops/crops.js";
import { Variety } from "../varieties/varieties.js";
import { Partner } from "../partners/partners.js";
import { Branch } from "../branches/branches.js";
import { Article } from "../articles/articles.js";
import { publicRouter as messagesPublic } from "../messages/messages.js";

const r = Router();
const live = { published: true };
const articleLive = () => ({ published: true, publishedAt: { $lte: new Date() } });

// Seconds until the next scheduled (published, future-dated) article goes live, or null. The website
// caches article lists for hours; this lets it cache for a short time when one is about to appear.
async function nextPublishIn(extra = {}) {
  const next = await Article.findOne({ published: true, publishedAt: { $gt: new Date() }, ...extra }).sort({ publishedAt: 1 }).select("publishedAt").lean();
  return next ? Math.max(1, Math.ceil((next.publishedAt - Date.now()) / 1000)) : null;
}

// Everything the home page + layout needs, in one cacheable call (all languages inside).
r.get(
  "/site",
  asyncHandler(async (_req, res) => {
    const [settings, content, crops, varieties, partners, branches] = await Promise.all([
      Settings.getSingleton().then((s) => s.populate(["general.logo", "general.favicon", "seo.ogImage"])),
      Content.getSingleton().then((c) => c.populate(["hero.image", "mission.background"])),
      Crop.find(live).sort({ order: 1 }).populate("image"),
      // varieties of an unpublished crop are hidden too (populate yields crop: null for them)
      Variety.find(live).sort({ order: 1 }).populate(["image", { path: "crop", select: "key", match: live }]),
      Partner.find(live).sort({ order: 1 }).populate("logo"),
      Branch.find(live).sort({ order: 1 }),
    ]);
    const s = settings.toJSON();
    res.json({
      settings: { general: s.general, seo: s.seo, pixels: s.pixels.enabled ? s.pixels : { enabled: false } },
      content,
      crops,
      varieties: varieties.filter((v) => v.crop),
      partners,
      branches,
    });
  }),
);

r.get(
  "/articles",
  asyncHandler(async (req, res) => {
    const limit = Math.min(60, Math.max(1, parseInt(req.query.limit) || 30));
    const [items, nextIn] = await Promise.all([Article.find(articleLive()).sort({ publishedAt: -1 }).limit(limit).select("-blocks").populate("cover"), nextPublishIn()]);
    res.json({ items, nextPublishIn: nextIn });
  }),
);

r.get(
  "/articles/:slug",
  asyncHandler(async (req, res) => {
    const item = await Article.findOne({ slug: req.params.slug, ...articleLive() }).populate(["cover", "blocks.image", "blocks.images"]);
    if (!item) {
      // scheduled but not live yet: still a 404, plus when it goes live so the site re-checks then
      const nextIn = await nextPublishIn({ slug: req.params.slug });
      if (nextIn) return res.status(404).json({ message: "Article not found", nextPublishIn: nextIn });
      throw notFound("Article not found");
    }
    res.json({ item });
  }),
);

r.get(
  "/sitemap",
  asyncHandler(async (_req, res) => {
    const [articles, nextIn] = await Promise.all([Article.find(articleLive()).select("slug updatedAt").sort({ publishedAt: -1 }), nextPublishIn()]);
    res.json({ articles, nextPublishIn: nextIn });
  }),
);

r.use("/contact", messagesPublic);

export default r;
