import { revalidateTag } from "next/cache";
import { timingSafeEqual } from "node:crypto";

const ALLOWED = new Set(["site", "articles"]);

function safeEqual(a, b) {
  const x = Buffer.from(String(a || ""));
  const y = Buffer.from(String(b || ""));
  return x.length === y.length && timingSafeEqual(x, y);
}

// Called by the API after every content change so visitors see updates immediately.
export async function POST(request) {
  const secret = process.env.REVALIDATE_SECRET;
  if (!secret || !safeEqual(request.headers.get("x-revalidate-secret"), secret)) {
    return Response.json({ message: "Unauthorized" }, { status: 401 });
  }
  const body = await request.json().catch(() => ({}));
  const tags = (Array.isArray(body.tags) ? body.tags : ["site"]).filter((t) => typeof t === "string" && (ALLOWED.has(t) || t.startsWith("article:")));
  for (const tag of tags) revalidateTag(tag, { expire: 0 });
  return Response.json({ revalidated: tags });
}
