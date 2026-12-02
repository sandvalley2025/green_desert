"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { FiCheckCircle, FiAlertCircle, FiSend } from "react-icons/fi";
import { API_URL } from "@/lib/config";

const field = "w-full rounded-xl border border-line bg-cream px-4 py-3 text-[15px] text-[#111] placeholder:text-soft/70 focus:border-leaf";

export default function ContactForm({ lang, t }) {
  const f = t.form;
  const [v, setV] = useState({ name: "", phone: "", email: "", subject: "", message: "", website: "" });
  const [errors, setErrors] = useState({});
  const [state, setState] = useState("idle"); // idle | sending | ok | error | limited
  const set = (k) => (e) => setV((s) => ({ ...s, [k]: e.target.value }));

  function validate() {
    const e = {};
    if (v.name.trim().length < 2) e.name = f.nameRequired;
    if (!v.phone.trim() && !v.email.trim()) e.phone = f.contactRequired;
    if (v.email.trim() && !/^\S+@\S+\.\S+$/.test(v.email.trim())) e.email = f.emailInvalid;
    if (v.message.trim().length < 5) e.message = f.messageShort;
    return e;
  }

  async function submit(ev) {
    ev.preventDefault();
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length) return;
    setState("sending");
    try {
      const res = await fetch(`${API_URL}/public/contact`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ...v, lang }),
      });
      if (res.status === 429) return setState("limited");
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        if (data.errors) setErrors(data.errors);
        return setState("error");
      }
      setState("ok");
      setV({ name: "", phone: "", email: "", subject: "", message: "", website: "" });
      // Meta Pixel lead event, if the pixel is installed
      if (typeof window !== "undefined" && window.fbq) window.fbq("track", "Lead");
    } catch {
      setState("error");
    }
  }

  const err = (k) => errors[k] && <p role="alert" className="m-0 mt-1 text-[13px] text-red-700">{errors[k]}</p>;
  const inv = (k) => (errors[k] ? { "aria-invalid": true } : {});

  return (
    // titled by the section heading (#contact-form-title) in MessageSection
    <form onSubmit={submit} noValidate className="flex flex-col gap-4 rounded-[26px] bg-white p-6 text-[#111] shadow-xl sm:p-8" aria-labelledby="contact-form-title">

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-1.5 text-sm font-semibold text-forest-deep">
          {f.name}
          <input value={v.name} onChange={set("name")} autoComplete="name" maxLength={100} className={field} {...inv("name")} />
          {err("name")}
        </label>
        <label className="flex flex-col gap-1.5 text-sm font-semibold text-forest-deep">
          {f.phone}
          <input value={v.phone} onChange={set("phone")} type="tel" dir="ltr" autoComplete="tel" maxLength={40} className={`${field} text-start`} {...inv("phone")} />
          {err("phone")}
        </label>
        <label className="flex flex-col gap-1.5 text-sm font-semibold text-forest-deep">
          {f.email}
          <input value={v.email} onChange={set("email")} type="email" dir="ltr" autoComplete="email" maxLength={120} className={`${field} text-start`} {...inv("email")} />
          {err("email")}
        </label>
        <label className="flex flex-col gap-1.5 text-sm font-semibold text-forest-deep">
          {f.subject}
          <input value={v.subject} onChange={set("subject")} maxLength={150} className={field} />
        </label>
      </div>

      <label className="flex flex-col gap-1.5 text-sm font-semibold text-forest-deep">
        {f.message}
        <textarea value={v.message} onChange={set("message")} rows={5} maxLength={4000} className={`${field} resize-y`} {...inv("message")} />
        {err("message")}
      </label>

      {/* honeypot: hidden from people, bots fill it */}
      <div aria-hidden="true" className="absolute -start-[9999px] h-0 w-0 overflow-hidden">
        <label>
          Website
          <input tabIndex={-1} autoComplete="off" value={v.website} onChange={set("website")} />
        </label>
      </div>

      <button
        type="submit"
        disabled={state === "sending"}
        className="inline-flex items-center justify-center gap-2 self-start rounded-full bg-leaf px-8 py-3 text-base font-bold text-ink-green transition-colors hover:bg-forest hover:text-white disabled:cursor-wait disabled:opacity-70"
      >
        <FiSend aria-hidden="true" className="rtl:-scale-x-100" />
        {state === "sending" ? f.sending : f.send}
      </button>

      <div aria-live="polite">
        <AnimatePresence>
          {state === "ok" && (
            <motion.p initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="m-0 flex items-start gap-2 rounded-xl bg-pale p-3 text-[15px] text-forest">
              <FiCheckCircle className="mt-1 flex-none" /> {f.success}
            </motion.p>
          )}
          {(state === "error" || state === "limited") && (
            <motion.p initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="m-0 flex items-start gap-2 rounded-xl bg-red-50 p-3 text-[15px] text-red-800">
              <FiAlertCircle className="mt-1 flex-none" /> {state === "limited" ? f.tooMany : f.error}
            </motion.p>
          )}
        </AnimatePresence>
      </div>
    </form>
  );
}
