import axios from "axios";
import { env } from "../config/env.js";

// Tells the Next.js site to drop its cache for the given tags.
// Callers may fire & forget; it never throws and resolves to true when the site confirmed it.
export function revalidateFrontend(tags = ["site"]) {
  if (!env.revalidateSecret || !env.revalidateUrl) return Promise.resolve(false);
  return axios
    .post(`${env.revalidateUrl}/internal/revalidate`, { tags }, { headers: { "x-revalidate-secret": env.revalidateSecret }, timeout: 8000 })
    .then(() => true)
    .catch((e) => {
      console.warn("[revalidate] failed:", e.code || e.message);
      return false;
    });
}
