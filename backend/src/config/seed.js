import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import mongoose from "mongoose";
import sharp from "sharp";
import { env, assertEnv } from "./env.js";
import { connectDB } from "./db.js";
import { ensureAdmin } from "./ensureAdmin.js";
import { processImage } from "../utils/image.js";
import { Media } from "../modules/media/media.model.js";
import { Settings } from "../modules/settings/settings.model.js";
import { Content } from "../modules/content/content.js";
import { Crop } from "../modules/crops/crops.js";
import { Variety } from "../modules/varieties/varieties.js";
import { Partner } from "../modules/partners/partners.js";
import { Branch } from "../modules/branches/branches.js";
import { Article } from "../modules/articles/articles.js";
import { IMAGES, CROPS, VARIETIES, PARTNERS, BRANCHES, ARTICLES, CONTENT, SETTINGS } from "./seedData.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const IMG_DIR = path.resolve(__dirname, "../../../green-desert-website/images");
const BRAND_LOGO = path.resolve(__dirname, "../../../docs/branding/Green Desert Logo, Fully Transparent.png");
const force = process.argv.includes("--force");

async function main() {
  assertEnv();
  await connectDB();
  await ensureAdmin();

  if (!force && (await Crop.countDocuments())) {
    console.log("[seed] Content already exists. Use `npm run seed -- --force` to wipe content and re-import.");
    return process.exit(0);
  }
  if (force) {
    console.log("[seed] --force: removing existing content (admin and messages are kept)…");
    const old = await Media.find();
    for (const m of old) await (await import("../utils/image.js")).removeFiles(m.files);
    await Promise.all([Media, Crop, Variety, Partner, Branch, Article, Content, Settings].map((M) => M.deleteMany({})));
  }

  // ---- images ----
  const media = {};
  for (const [file, alt] of Object.entries(IMAGES)) {
    // the company logo comes from the official branding file (trimmed of its transparent margin)
    const buf = file === "logo.png"
      ? await sharp(await fs.readFile(BRAND_LOGO)).trim({ threshold: 10 }).png().toBuffer()
      : await fs.readFile(path.join(IMG_DIR, file));
    const data = await processImage(buf, file);
    media[file] = (await Media.create({ ...data, alt }))._id;
    process.stdout.write(`\r[seed] images ${Object.keys(media).length}/${Object.keys(IMAGES).length}`);
  }
  console.log();
  const m = (f) => (f ? media[f] || null : null);

  // ---- settings & content ----
  const s = await Settings.getSingleton();
  s.set("general", { ...SETTINGS.general, logo: m(SETTINGS.general.logo) });
  s.set("contact", SETTINGS.contact);
  s.set("seo", { ...SETTINGS.seo, ogImage: m("hero.jpg"), robotsIndex: true });
  await s.save();

  const c = await Content.getSingleton();
  c.set({
    ...CONTENT,
    hero: { title: CONTENT.hero.title, image: m(CONTENT.hero.image) },
    mission: { ...CONTENT.mission, background: m(CONTENT.mission.background) },
  });
  await c.save();

  // ---- crops / varieties ----
  const cropIds = {};
  let i = 0;
  for (const crop of CROPS) {
    const doc = await Crop.create({ ...crop, image: m(crop.image), order: i++ });
    cropIds[crop.key] = doc._id;
  }
  i = 0;
  for (const v of VARIETIES) await Variety.create({ ...v, crop: cropIds[v.crop], image: m(v.image), order: i++ });

  // ---- partners / branches ----
  i = 0;
  for (const p of PARTNERS) await Partner.create({ ...p, logo: m(p.logo), order: i++ });
  i = 0;
  for (const b of BRANCHES) await Branch.create({ ...b, order: i++ });

  // ---- articles ----
  for (const a of ARTICLES) {
    await Article.create({
      ...a,
      publishedAt: new Date(a.publishedAt),
      cover: m(a.cover),
      blocks: a.blocks.map((b) => ({ ...b, image: m(b.image), images: (b.images || []).map(m) })),
    });
  }

  console.log(`[seed] done: ${Object.keys(media).length} images, ${CROPS.length} crops, ${VARIETIES.length} varieties, ${PARTNERS.length} partners, ${BRANCHES.length} branches, ${ARTICLES.length} articles.`);
  await mongoose.disconnect();
}

main().catch((e) => {
  console.error("[seed] failed:", e);
  process.exit(1);
});
