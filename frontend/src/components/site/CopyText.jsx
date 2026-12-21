"use client";
import { useRef, useState } from "react";

/** Text that copies itself to the clipboard on click and briefly says so. */
export default function CopyText({ value, lang, className = "" }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef(null);

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      // Clipboard API unavailable (insecure context): fall back to a hidden textarea.
      const ta = document.createElement("textarea");
      ta.value = value;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand("copy"); } catch {}
      ta.remove();
    }
    setCopied(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), 1800);
  }

  const done = lang === "ar" ? "تم النسخ" : "Copied";
  const hint = lang === "ar" ? "اضغط للنسخ" : "Click to copy";

  return (
    <button
      type="button"
      onClick={copy}
      dir="ltr"
      title={hint}
      aria-label={`${hint}: ${value}`}
      className={`cursor-pointer border-0 text-start ${className}`}
    >
      {copied ? <span dir={lang === "ar" ? "rtl" : "ltr"}>{done} ✓</span> : value}
      <span role="status" aria-live="polite" className="sr-only">{copied ? done : ""}</span>
    </button>
  );
}
