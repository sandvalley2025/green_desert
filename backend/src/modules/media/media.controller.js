import { z } from "zod";
import { Media } from "./media.model.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { badRequest, notFound, ApiError } from "../../utils/ApiError.js";
import { processImage, removeFiles } from "../../utils/image.js";
import { findUsage } from "./usage.js";
import { revalidateFrontend } from "../../utils/revalidate.js";
import { zL } from "../../utils/schemas.js";

// how long replaced image files stay on disk for pages already open in browsers
const OLD_FILES_GRACE_MS = 10 * 60_000;

export const altSchema = z.object({ alt: zL(300) });

export const list = asyncHandler(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const limit = Math.min(60, Math.max(1, parseInt(req.query.limit) || 24));
  const q = String(req.query.q || "").trim();
  const filter = q
    ? { $or: [{ originalName: new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i") }, { "alt.ar": new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i") }, { "alt.en": new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i") }] }
    : {};
  const [items, total] = await Promise.all([
    Media.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    Media.countDocuments(filter),
  ]);
  res.json({ items, total, page, pages: Math.ceil(total / limit) });
});

export const upload = asyncHandler(async (req, res) => {
  const files = req.files || [];
  if (!files.length) throw badRequest("No file uploaded");
  let alt = {};
  try {
    alt = req.body.alt ? JSON.parse(req.body.alt) : {};
  } catch {
    /* ignore */
  }
  // process every file first; if one is bad, nothing from this request is kept
  const processed = [];
  try {
    for (const f of files) processed.push(await processImage(f.buffer, f.originalname));
  } catch (e) {
    await Promise.all(processed.map((p) => removeFiles(p.files)));
    throw e;
  }
  const created = [];
  for (const data of processed) created.push(await Media.create({ ...data, alt: { ar: alt.ar || "", en: alt.en || "" } }));
  res.status(201).json({ items: created });
});

export const updateAlt = asyncHandler(async (req, res) => {
  const doc = await Media.findById(req.params.id);
  if (!doc) throw notFound("Image not found");
  doc.alt = { ar: req.body.alt.ar ?? doc.alt.ar, en: req.body.alt.en ?? doc.alt.en };
  await doc.save();
  revalidateFrontend(["site", "articles"]);
  res.json({ item: doc });
});

// Replace the image behind the same id so every place that uses it updates automatically.
export const replace = asyncHandler(async (req, res) => {
  const doc = await Media.findById(req.params.id);
  if (!doc) throw notFound("Image not found");
  if (!req.file) throw badRequest("No file uploaded");
  const data = await processImage(req.file.buffer, req.file.originalname);
  const old = doc.files.map((f) => ({ key: f.key }));
  Object.assign(doc, { ...data });
  await doc.save();
  // Old files are removed only once the website has dropped its cached pages, and after a grace
  // period for pages already open in browsers. If the website can't be told, they are kept
  // (cached pages still point at them) — an orphan clean-up can remove them later.
  const refreshed = await revalidateFrontend(["site", "articles"]);
  if (refreshed) setTimeout(() => removeFiles(old).catch((e) => console.warn("[media] old files not removed:", e.message)), OLD_FILES_GRACE_MS).unref();
  else console.warn(`[media] website cache not refreshed; kept the previous files of ${doc._id}`);
  res.json({ item: doc });
});

export const usage = asyncHandler(async (req, res) => {
  res.json({ usage: await findUsage(req.params.id) });
});

export const remove = asyncHandler(async (req, res) => {
  const doc = await Media.findById(req.params.id);
  if (!doc) throw notFound("Image not found");
  const used = await findUsage(doc._id);
  if (used.length) throw new ApiError(409, "This image is in use and cannot be deleted", { usage: used });
  await removeFiles(doc.files);
  await doc.deleteOne();
  res.json({ ok: true });
});
