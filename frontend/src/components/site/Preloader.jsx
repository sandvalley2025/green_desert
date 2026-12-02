"use client";

import { useEffect, useState } from "react";
import LoaderScreen, { LOADER_FADE_MS as FADE_MS } from "./LoaderScreen";

const MAX_WAIT_MS = 20_000; // never trap the visitor behind the overlay
const ASSETS_WAIT_MS = 2_500; // once the content is in, wait at most this long for fonts + first image

const waitFor = (ms) => new Promise((r) => setTimeout(r, ms));

/** Resolves when the page content (streamed from the API) is in the document. */
function contentArrived() {
  const found = () => document.getElementById("main");
  if (found()) return Promise.resolve();
  return new Promise((resolve) => {
    const mo = new MutationObserver(() => found() && (mo.disconnect(), resolve()));
    mo.observe(document.body, { childList: true, subtree: true });
  });
}

/** Resolves when the first image of the page (hero / cover) has loaded, or failed. */
function firstImage() {
  const img = document.querySelector("#main img");
  if (!img || img.complete) return Promise.resolve();
  return new Promise((r) => {
    img.addEventListener("load", r, { once: true });
    img.addEventListener("error", r, { once: true });
  });
}

/**
 * Branded full-screen loader shown on the first page load, in the page's language, until the content has
 * come from the API and the fonts + first image are ready. It is part of the static shell (outside every
 * Suspense boundary) so it paints immediately; client-side navigations never show it again.
 */
export default function Preloader({ label, hint }) {
  const [phase, setPhase] = useState("shown"); // shown → leaving → gone

  useEffect(() => {
    let alive = true;
    const ready = contentArrived().then(() => Promise.race([Promise.all([document.fonts?.ready, firstImage()]), waitFor(ASSETS_WAIT_MS)]));
    Promise.race([ready, waitFor(MAX_WAIT_MS)]).then(() => {
      if (!alive) return;
      setPhase("leaving");
      setTimeout(() => alive && setPhase("gone"), FADE_MS);
    });
    return () => {
      alive = false;
    };
  }, []);

  if (phase === "gone") return null;
  const leaving = phase === "leaving";
  return (
    <>
      {/* without JavaScript the content is fully rendered: don't cover it */}
      <noscript>
        <style>{"#gd-preloader{display:none}"}</style>
      </noscript>
      <LoaderScreen id="gd-preloader" label={label} hint={hint} leaving={leaving} />
    </>
  );
}
