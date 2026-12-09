import mongoose from "mongoose";
import { z } from "zod";

/* ---------- mongoose helpers ---------- */
export const LocalizedSchema = new mongoose.Schema(
  { ar: { type: String, default: "", trim: true }, en: { type: String, default: "", trim: true } },
  { _id: false },
);
export const L = () => ({ type: LocalizedSchema, default: () => ({}) });
export const mediaRef = () => ({ type: mongoose.Schema.Types.ObjectId, ref: "Media", default: null });

/* ---------- zod helpers ---------- */
const oid = /^[a-f\d]{24}$/i;
export const zHttpUrl = (max = 300) => z.string().trim().max(max).url().refine((u) => /^https?:\/\//i.test(u), "Must start with http:// or https://");
export const zId = z.string().regex(oid, "Invalid id");
export const zMedia = z.union([zId, z.literal(""), z.null()]).transform((v) => (v ? v : null));
export const zL = (max = 2000) => z.object({ ar: z.string().trim().max(max).optional(), en: z.string().trim().max(max).optional() });
export const zLReq = (max = 300) => z.object({ ar: z.string().trim().max(max).optional(), en: z.string().trim().max(max).optional() }).refine((v) => (v.ar || v.en), "Required in at least one language");
export const zOrder = z.number().int().min(0).max(100000);
export const zPhone = z.string().trim().max(40);
export const zSlug = z.string().trim().toLowerCase().regex(/^[a-z0-9؀-ۿ]+(?:-[a-z0-9؀-ۿ]+)*$/i, "Use letters, numbers and dashes").max(120);

export const slugify = (s) =>
  String(s || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9؀-ۿ]+/gi, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 100);
