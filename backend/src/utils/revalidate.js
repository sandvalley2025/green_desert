import axios from "axios";
import { env } from "../config/env.js";

// Tells the Next.js site to drop its cache for the given tags (fire & forget).
export function revalidateFrontend(tags = ["site"]) {
  if (!env.revalidateSecret || !env.revalidateUrl) return;
  axios
    .post(`${env.revalidateUrl}/internal/revalidate`, { tags }, { headers: { "x-revalidate-secret": env.revalidateSecret }, timeout: 8000 })
    .catch((e) => console.warn("[revalidate] failed:", e.code || e.message));
}
