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

// Everything the home page + layout needs, in one cacheable call (all languages inside).
r.get(
  "/site",
  asyncHandler(async (_req, res) => {
    const [settings, content, crops, varieties, partners, branches] = await Promise.all([
      Settings.getSingleton().then((s) => s.populate(["general.logo", "general.favicon", "seo.ogImage"])),
      Content.getSingleton().then((c) => c.populate(["hero.image", "mission.background"])),
      Crop.find(live).sort({ order: 1 }).populate("image"),
      Variety.find(live).sort({ order: 1 }).populate(["image", { path: "crop", select: "key" }]),
      Partner.find(live).sort({ order: 1 }).populate("logo"),
      Branch.find(live).sort({ order: 1 }),
    ]);
    const s = settings.toJSON();
    res.json({
      settings: { general: s.general, seo: s.seo, pixels: s.pixels.enabled ? s.pixels : { enabled: false } },
      content,
      crops,
      varieties,
      partners,
      branches,
    });
  }),
);

r.get(
  "/articles",
  asyncHandler(async (req, res) => {
    const limit = Math.min(60, Math.max(1, parseInt(req.query.limit) || 30));
    const items = await Article.find(articleLive()).sort({ publishedAt: -1 }).limit(limit).select("-blocks").populate("cover");
    res.json({ items });
  }),
);

r.get(
  "/articles/:slug",
  asyncHandler(async (req, res) => {
    const item = await Article.findOne({ slug: req.params.slug, ...articleLive() }).populate(["cover", "blocks.image", "blocks.images"]);
    if (!item) throw notFound("Article not found");
    res.json({ item });
  }),
);

r.get(
  "/sitemap",
  asyncHandler(async (_req, res) => {
    const articles = await Article.find(articleLive()).select("slug updatedAt").sort({ publishedAt: -1 });
    res.json({ articles });
  }),
);

r.use("/contact", messagesPublic);

export default r;
