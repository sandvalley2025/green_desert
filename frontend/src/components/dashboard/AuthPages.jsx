"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { FiAlertCircle, FiArrowLeft, FiCheckCircle, FiLock, FiMail } from "react-icons/fi";
import { api, ApiError } from "@/lib/dash/api";
import { useLang, useT } from "./Providers";
import { Button, Field, Input, cx } from "./ui";
import { FieldRenderer } from "./forms";

export function AuthShell({ title, subtitle, children, footer }) {
  const { lang, setLang } = useLang();
  return (
    <div className="relative grid min-h-screen place-items-center overflow-hidden bg-forest-deep p-4">
      <div aria-hidden="true" className="pointer-events-none absolute -end-40 -top-40 h-[520px] w-[520px] rounded-full bg-leaf/10 blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-48 -start-32 h-[480px] w-[480px] rounded-full bg-forest/60 blur-3xl" />
      <button
        type="button"
        onClick={() => setLang(lang === "ar" ? "en" : "ar")}
        className="absolute end-4 top-4 z-10 cursor-pointer rounded-full border border-white/25 px-4 py-1.5 text-[13px] font-bold text-white hover:bg-white/10"
      >
        {lang === "ar" ? "English" : "عربي"}
      </button>
      <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: [0.2, 0.7, 0.2, 1] }} className="relative w-full max-w-[440px]">
        <div className="mb-6 flex flex-col items-center gap-3 text-center">
          <div className="rounded-[22px] bg-[#FAF8F3] px-6 py-3.5 shadow-lg">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/logo.png" alt="Green Desert" className="block h-16 w-auto" />
          </div>
          <div className="font-heading text-sm font-bold uppercase tracking-[0.2em] text-[#9DB38A]">Green Desert CMS</div>
        </div>
        <div className="rounded-[28px] bg-white p-7 shadow-2xl sm:p-9">
          <h1 className="m-0 font-heading text-[26px] font-bold text-forest-deep">{title}</h1>
          {subtitle && <p className="m-0 mt-1.5 text-[14.5px] text-soft">{subtitle}</p>}
          <div className="mt-6">{children}</div>
        </div>
        {footer && <div className="mt-5 text-center text-sm text-[#9DB38A]">{footer}</div>}
      </motion.div>
    </div>
  );
}

const Alert = ({ tone = "error", children }) => (
  <div role="alert" className={cx("mb-4 flex items-start gap-2.5 rounded-xl p-3 text-[14px]", tone === "error" ? "bg-red-50 text-red-800" : "bg-pale text-forest")}>
    {tone === "error" ? <FiAlertCircle className="mt-0.5 flex-none" /> : <FiCheckCircle className="mt-0.5 flex-none" />}
    <span>{children}</span>
  </div>
);

/* ------------------------------------------------------------------ login */
export function LoginPage() {
  const t = useT();
  const router = useRouter();
  const qc = useQueryClient();
  const [v, setV] = useState({ email: "", password: "", remember: true });
  const [errors, setErrors] = useState({});
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    const er = {};
    if (!/^\S+@\S+\.\S+$/.test(v.email.trim())) er.email = t("Enter a valid email");
    if (!v.password) er.password = t("Enter your password");
    setErrors(er);
    setMsg("");
    if (Object.keys(er).length) return;
    setBusy(true);
    try {
      const { admin } = await api("/auth/login", { method: "POST", body: { email: v.email.trim(), password: v.password, remember: v.remember }, auth: false });
      qc.setQueryData(["me"], admin);
      router.replace("/dashboard");
    } catch (err) {
      setMsg(err instanceof ApiError ? t(err.message) : t("Could not reach the server"));
      setErrors(err.errors || {});
      setBusy(false);
    }
  }

  return (
    <AuthShell title={t("Welcome back")} subtitle={t("Sign in to manage the Green Desert website")}>
      <form onSubmit={submit} noValidate className="flex flex-col gap-4">
        {msg && <Alert>{msg}</Alert>}
        <Field label={t("Email")} error={errors.email}>
          <Input type="email" dir="ltr" autoComplete="username" autoFocus value={v.email} onChange={(e) => setV({ ...v, email: e.target.value })} invalid={!!errors.email} />
        </Field>
        <FieldRenderer spec={{ type: "password", name: "password", label: "Password", autoComplete: "current-password" }} value={v.password} onChange={(x) => setV({ ...v, password: x })} errors={errors} path="password" />
        <div className="flex items-center justify-between gap-3 text-sm">
          <label className="flex cursor-pointer items-center gap-2 text-body-muted">
            <input type="checkbox" checked={v.remember} onChange={(e) => setV({ ...v, remember: e.target.checked })} className="h-4 w-4 accent-[#6FA533]" />
            {t("Keep me signed in")}
          </label>
          <Link href="/dashboard/forgot-password" className="font-semibold text-leaf-text no-underline hover:underline">
            {t("Forgot password?")}
          </Link>
        </div>
        <Button type="submit" loading={busy} icon={FiLock} className="mt-1 w-full py-3">
          {t("Sign in")}
        </Button>
      </form>
    </AuthShell>
  );
}

/* --------------------------------------------------------- forgot password */
export function ForgotPage() {
  const t = useT();
  const [email, setEmail] = useState("");
  const [state, setState] = useState("idle");
  const [err, setErr] = useState("");

  async function submit(e) {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setErr(t("Enter a valid email"));
    setErr("");
    setState("busy");
    try {
      await api("/auth/forgot-password", { method: "POST", body: { email: email.trim() }, auth: false });
      setState("sent");
    } catch (e2) {
      setErr(e2.message);
      setState("idle");
    }
  }

  return (
    <AuthShell
      title={t("Reset your password")}
      subtitle={t("Enter the admin email and we'll send you a reset link.")}
      footer={
        <Link href="/dashboard/login" className="inline-flex items-center gap-1.5 text-[#C7D6B8] no-underline hover:text-white">
          <FiArrowLeft className="rtl:-scale-x-100" /> {t("Back to sign in")}
        </Link>
      }
    >
      {state === "sent" ? (
        <Alert tone="ok">{t("If that email belongs to the admin account, a reset link is on its way. It is valid for 30 minutes. Make sure Email (SMTP) is configured in Settings.")}</Alert>
      ) : (
        <form onSubmit={submit} noValidate className="flex flex-col gap-4">
          {err && <Alert>{err}</Alert>}
          <Field label={t("Email")}>
            <Input type="email" dir="ltr" autoComplete="email" autoFocus value={email} onChange={(e) => setEmail(e.target.value)} />
          </Field>
          <Button type="submit" loading={state === "busy"} icon={FiMail} className="w-full py-3">
            {t("Send reset link")}
          </Button>
        </form>
      )}
    </AuthShell>
  );
}

/* --------------------------------------------------------- password helpers */
export function PasswordStrength({ value }) {
  const t = useT();
  const rules = [
    [value.length >= 8, t("At least 8 characters")],
    [/[A-Za-z]/.test(value), t("Contains a letter")],
    [/\d/.test(value), t("Contains a number")],
    [value.length >= 12 || /[^A-Za-z0-9]/.test(value), t("Longer or with a symbol (stronger)")],
  ];
  const score = rules.filter((r) => r[0]).length;
  return (
    <div className="flex flex-col gap-2" aria-live="polite">
      <div className="flex gap-1.5">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className={cx("h-1.5 flex-1 rounded-full transition-colors", i < score ? (score <= 2 ? "bg-amber-400" : "bg-leaf-dark") : "bg-line")} />
        ))}
      </div>
      <ul className="m-0 grid list-none gap-0.5 p-0 text-[12.5px] sm:grid-cols-2">
        {rules.map(([ok, label]) => (
          <li key={label} className={cx("flex items-center gap-1.5", ok ? "text-forest" : "text-soft")}>
            <FiCheckCircle size={13} className={ok ? "text-leaf-dark" : "opacity-40"} /> {label}
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ---------------------------------------------------------- reset password */
function ResetForm() {
  const t = useT();
  const router = useRouter();
  const token = useSearchParams().get("token") || "";
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [errors, setErrors] = useState({});
  const [msg, setMsg] = useState("");
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    const er = {};
    if (pw.length < 8 || !/[A-Za-z]/.test(pw) || !/\d/.test(pw)) er.password = t("Use at least 8 characters with a letter and a number");
    if (pw !== pw2) er.confirm = t("Passwords do not match");
    setErrors(er);
    if (Object.keys(er).length) return;
    setBusy(true);
    try {
      await api("/auth/reset-password", { method: "POST", body: { token, password: pw }, auth: false });
      setDone(true);
      setTimeout(() => router.replace("/dashboard/login"), 2500);
    } catch (err) {
      setMsg(t(err.message));
      setBusy(false);
    }
  }

  if (!token) return <Alert>{t("This reset link is missing its token. Request a new one.")}</Alert>;
  if (done) return <Alert tone="ok">{t("Password updated. Redirecting to sign in…")}</Alert>;
  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4">
      {msg && <Alert>{msg}</Alert>}
      <FieldRenderer spec={{ type: "password", name: "p", label: "New password" }} value={pw} onChange={setPw} errors={errors} path="password" />
      <PasswordStrength value={pw} />
      <FieldRenderer spec={{ type: "password", name: "p2", label: "Confirm new password" }} value={pw2} onChange={setPw2} errors={errors} path="confirm" />
      <Button type="submit" loading={busy} icon={FiLock} className="w-full py-3">
        {t("Set new password")}
      </Button>
    </form>
  );
}

export function ResetPage() {
  const t = useT();
  return (
    <AuthShell title={t("Choose a new password")} subtitle={t("You will be signed out of every device.")} footer={<Link href="/dashboard/login" className="text-[#C7D6B8] no-underline hover:text-white">{t("Back to sign in")}</Link>}>
      <Suspense fallback={null}>
        <ResetForm />
      </Suspense>
    </AuthShell>
  );
}
