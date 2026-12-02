import { Suspense } from "react";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { LOCALES } from "@/lib/config";

export function generateStaticParams() {
  return LOCALES.map((lang) => ({ lang, rest: ["not-found"] }));
}

// Any unknown URL under /en or /ar renders the localized 404 (resolved per request).
async function Missing() {
  await connection();
  notFound();
}

export default function CatchAll() {
  return (
    <Suspense fallback={null}>
      <Missing />
    </Suspense>
  );
}
