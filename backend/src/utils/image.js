import path from "node:path";
import fs from "node:fs/promises";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { badRequest } from "./ApiError.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const UPLOAD_DIR = path.resolve(__dirname, "../../uploads");

const ALLOWED = new Set(["jpeg", "png", "webp", "avif"]);
const WIDTHS = [480, 960, 1600];
const MAX_PIXELS = 60_000_000;

/**
 * Validates (by decoding, not by trusting extension/mime), strips metadata,
 * auto-rotates and writes responsive WebP variants + a tiny blur placeholder.
 */
export async function processImage(buffer, originalName = "") {
  let meta;
  try {
    meta = await sharp(buffer, { limitInputPixels: MAX_PIXELS }).metadata();
  } catch {
    throw badRequest("The file is not a valid image");
  }
  if (!ALLOWED.has(meta.format)) throw badRequest("Unsupported image type. Use JPG, PNG, WebP or AVIF.");

  const base = sharp(buffer, { limitInputPixels: MAX_PIXELS }).rotate(); // rotate() also drops EXIF orientation
  const { data: rotated, info } = await base.clone().toBuffer({ resolveWithObject: true });
  const srcW = info.width;
  const srcH = info.height;

  const now = new Date();
  const dir = path.join(String(now.getUTCFullYear()), String(now.getUTCMonth() + 1).padStart(2, "0"));
  await fs.mkdir(path.join(UPLOAD_DIR, dir), { recursive: true });
  const id = crypto.randomUUID();

  const targets = WIDTHS.filter((w) => w < srcW);
  targets.push(Math.min(srcW, WIDTHS[WIDTHS.length - 1]));
  const uniq = [...new Set(targets)].sort((a, b) => a - b);

  const files = [];
  try {
  for (const w of uniq) {
    const out = await sharp(rotated).resize({ width: w, withoutEnlargement: true }).webp({ quality: 80, effort: 4 }).toBuffer({ resolveWithObject: true });
    const key = `${dir.split(path.sep).join("/")}/${id}-${w}.webp`;
    await fs.writeFile(path.join(UPLOAD_DIR, key), out.data);
    files.push({ w: out.info.width, h: out.info.height, key, bytes: out.data.length });
  }

  const blurBuf = await sharp(rotated).resize({ width: 16 }).blur(1).webp({ quality: 40 }).toBuffer();
  return {
    originalName: String(originalName).slice(0, 200),
    width: srcW,
    height: srcH,
    bytes: buffer.length,
    mime: "image/webp",
    blur: `data:image/webp;base64,${blurBuf.toString("base64")}`,
    files,
  };
  } catch (e) {
    await removeFiles(files); // no half-written variants left behind
    throw e;
  }
}

export async function removeFiles(files = []) {
  await Promise.all(
    files.map((f) => {
      const full = path.resolve(UPLOAD_DIR, f.key);
      if (!full.startsWith(UPLOAD_DIR)) return null; // path traversal guard
      return fs.unlink(full).catch(() => {});
    }),
  );
}
