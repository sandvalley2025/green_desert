"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FiAlertCircle, FiCheckCircle, FiChevronDown, FiMail, FiPlus, FiSave, FiSearch, FiSend, FiShare2 } from "react-icons/fi";
import { api, ApiError } from "@/lib/dash/api";
import { emptyFor, payloadFor } from "@/lib/dash/utils";
import { FormFields, useFormState } from "./forms";
import { useT, useToast } from "./Providers";
import { Badge, Button, Card, Field, Input, Skeleton, Textarea, cx } from "./ui";

/* ----------------------------------------------------------------- shared */
export const useSettings = () => useQuery({ queryKey: ["settings"], queryFn: () => api("/settings").then((d) => d.settings), staleTime: 2 * 60_000 });

function toForm(fields, source) {
  return Object.fromEntries(fields.map((f) => [f.name, source?.[f.name] ?? emptyFor([f])[f.name]]));
}

/** Save-able card for one settings section. `map` converts API data → form state. */
export function SectionForm(props) {
  const { settings, section, fields, map, title, description, icon: Icon } = props;
  const t = useT();
  const [bump, setBump] = useState(0);
  if (!settings && props.loadError) {
    return (
      <Card className="flex flex-col items-center gap-3 p-6 text-center">
        <h2 className="m-0 font-heading text-lg font-bold text-forest-deep">{t(title)}</h2>
        <p role="alert" className="m-0 text-[13.5px] text-red-700">{t(props.loadError.message)}</p>
        <Button variant="outline" size="sm" onClick={() => props.onRetry()}>{t("Retry")}</Button>
      </Card>
    );
  }
  if (!settings) {
    return (
      <Card className="p-5 sm:p-7">
        <div className="mb-5 flex items-start gap-3">
          {Icon && <span className="grid h-10 w-10 flex-none place-items-center rounded-xl bg-pale text-forest"><Icon size={19} /></span>}
          <div>
            <h2 className="m-0 font-heading text-lg font-bold text-forest-deep">{t(title)}</h2>
            {description && <p className="m-0 mt-0.5 text-[13.5px] text-soft">{t(description)}</p>}
          </div>
        </div>
        <Skeleton className="h-48" />
      </Card>
    );
  }
  const server = map ? map(settings) : toForm(fields, settings[section]);
  // Remount (fresh, clean form) only when THIS section's server data changes, e.g. right after saving it.
  return <SectionFormInner key={`${bump}:${JSON.stringify(server)}`} {...props} server={server} onSaved={() => setBump((b) => b + 1)} />;
}

function SectionFormInner({ section, fields, title, description, icon: Icon, server, children, afterSave, onSaved, saveLabel, base: apiBase = "/settings", cacheKey = ["settings"], respKey = "settings", bodyIsArray }) {
  const t = useT();
  const toast = useToast();
  const qc = useQueryClient();
  const form = useFormState(server);
  const bodyFrom = (value) => {
    const p = payloadFor(fields, value);
    return bodyIsArray ? p[fields[0].name] : p;
  };
  const [base] = useState(() => JSON.stringify(bodyFrom(server)));
  const bodyOf = () => bodyFrom(form.value);
  const dirty = JSON.stringify(bodyOf()) !== base;
  const save = useMutation({
    mutationFn: () => api(`${apiBase}/${section}`, { method: "PUT", body: bodyOf() }),
    onSuccess: (resp) => {
      const s = resp[respKey];
      qc.setQueryData(cacheKey, s);
      if (apiBase !== "/settings") qc.invalidateQueries({ queryKey: ["overview"] });
      toast.success(t("Settings saved"));
      afterSave?.(s);
      onSaved?.();
    },
    onError: (e) => {
      if (e instanceof ApiError && e.errors) {
        // an array body is validated on its own, so paths come back as "0.value": put the field name in front
        const name = fields[0].name;
        form.setErrors(bodyIsArray ? Object.fromEntries(Object.entries(e.errors).map(([k, v]) => [k && k !== "_" ? `${name}.${k}` : name, v])) : e.errors);
      }
      toast.error(e.message === "Validation failed" ? t("Please fix the highlighted fields") : t(e.message));
    },
  });

  return (
    <Card className="p-5 sm:p-7">
      <div className="mb-5 flex items-start gap-3">
        {Icon && <span className="grid h-10 w-10 flex-none place-items-center rounded-xl bg-pale text-forest"><Icon size={19} /></span>}
        <div className="min-w-0">
          <h2 className="m-0 font-heading text-lg font-bold text-forest-deep">{t(title)}</h2>
          {description && <p className="m-0 mt-0.5 text-[13.5px] text-soft">{t(description)}</p>}
        </div>
      </div>
      <FormFields fields={fields} form={form} ctx={{}} />
      {children?.({ form })}
      <div className="mt-6 flex flex-wrap items-center justify-end gap-3 border-t border-line/70 pt-4">
        {dirty && <span className="me-auto text-[13px] font-semibold text-amber-700">{t("Unsaved changes")}</span>}
        <Button icon={FiSave} loading={save.isPending} disabled={!dirty} onClick={() => save.mutate()}>
          {saveLabel || t("Save changes")}
        </Button>
      </div>
    </Card>
  );
}

const ResultNote = ({ r }) =>
  r ? (
    <p role="status" className={cx("m-0 flex items-start gap-2 rounded-xl p-3 text-[13.5px]", r.ok ? "bg-pale text-forest" : "bg-red-50 text-red-800")}>
      {r.ok ? <FiCheckCircle className="mt-0.5 flex-none" /> : <FiAlertCircle className="mt-0.5 flex-none" />} {r.text}
    </p>
  ) : null;

/* ------------------------------- general settings (used by SectionPages) */
export const identityFields = [
  { name: "siteName", type: "localized", label: "Site name", max: 120 },
  { name: "tagline", type: "localized", label: "Tagline", max: 300 },
  { name: "logo", type: "image", label: "Logo", hint: "Shown in the header and footer. Transparent or light background works best.", contain: true },
  { name: "favicon", type: "image", label: "Favicon", hint: "Square image, at least 64×64", aspect: "aspect-square", contain: true },
];

export const footerContactFields = [
  { name: "phones", type: "strings", label: "Phone numbers", inputType: "tel", dir: "ltr", addLabel: "Add phone" },
  { name: "emails", type: "strings", label: "Public email addresses", inputType: "email", dir: "ltr", addLabel: "Add email" },
  { name: "address", type: "localized", label: "Address line (footer)", max: 300 },
  {
    name: "social", type: "group", fields: [
      { name: "facebook", type: "url", label: "Facebook URL", placeholder: "https://facebook.com/…" },
      { name: "instagram", type: "url", label: "Instagram URL", placeholder: "https://instagram.com/…" },
      { name: "youtube", type: "url", label: "YouTube URL", placeholder: "https://youtube.com/…" },
      { name: "whatsapp", type: "text", label: "WhatsApp number or link", placeholder: "201012345678", dir: "ltr", hint: "Digits with country code, or a wa.me link" },
      { name: "x", type: "url", label: "X (Twitter) URL" },
      { name: "linkedin", type: "url", label: "LinkedIn URL" },
      { name: "tiktok", type: "url", label: "TikTok URL" },
    ], cols: 2,
  },
];

/* -------------------------------------------------------------------- SEO */
const seoFields = [
  { name: "defaultTitle", type: "localized", label: "Default page title", max: 120, hint: "Used when a page has no title of its own" },
  { name: "defaultDescription", type: "localized", label: "Default meta description", multiline: true, rows: 3, max: 320, hint: "150–160 characters is ideal" },
  { name: "keywords", type: "localized", label: "Keywords (comma separated)", max: 300 },
  { name: "ogImage", type: "image", label: "Default social sharing image", hint: "1200×630 works best. Used by Facebook, WhatsApp, X, LinkedIn previews." },
  { name: "robotsIndex", type: "switch", label: "Allow search engines to index the site", hint: "Turn off while the site is under construction", default: true },
];

export function SeoTab({ settings }) {
  const t = useT();
  return (
    <div className="grid gap-5">
      <SectionForm section="seo" fields={seoFields} title="SEO defaults" description="Fallbacks for every page. Pages and articles can override these in their own SEO fields." icon={FiSearch} settings={settings} />
      <Card className="p-5 text-[13.5px] leading-7 text-body-muted">
        <b className="text-forest-deep">{t("Already handled automatically")}:</b> {t("canonical URLs, hreflang for English/Arabic, Open Graph and Twitter cards, sitemap.xml, robots.txt, and structured data (Organization, LocalBusiness, Article, Breadcrumbs).")}
      </Card>
    </div>
  );
}

/* --------------------------------------------------------------- Tracking */
const pixelFields = [
  { name: "enabled", type: "switch", label: "Enable tracking scripts", default: true },
  { name: "metaPixelId", type: "text", label: "Meta (Facebook) Pixel ID", placeholder: "1234567890123456", dir: "ltr", hint: "Facebook Events Manager → Data sources → your Pixel. Page views and contact-form “Lead” events are tracked automatically.", max: 30 },
  { name: "ga4Id", type: "text", label: "Google Analytics 4 Measurement ID", placeholder: "G-XXXXXXXXXX", dir: "ltr", max: 24 },
  { name: "gtmId", type: "text", label: "Google Tag Manager ID", placeholder: "GTM-XXXXXXX", dir: "ltr", max: 24 },
  { name: "customHeadScript", type: "textarea", label: "Custom JavaScript (advanced)", hint: "Plain JavaScript only (no <script> tags). Runs on every page after load.", rows: 5, mono: true, dir: "ltr", max: 20000 },
];

export function TrackingTab({ settings }) {
  return <SectionForm section="pixels" fields={pixelFields} title="Tracking pixels" description="Add the Meta Pixel and other analytics. Changes go live on the website immediately." icon={FiShare2} settings={settings} />;
}

/* ------------------------------------------------------------------ Email */
const receiverFields = [{ name: "receiverEmail", type: "email", label: "Send contact-form messages to", placeholder: "inbox@example.com", hint: "Every message from the website contact form is emailed to this address." }];
const smtpFields = [
  { name: "enabled", type: "switch", label: "Send emails through SMTP", default: false },
  { name: "host", type: "text", label: "SMTP host", placeholder: "smtp.gmail.com", dir: "ltr", max: 120 },
  { name: "port", type: "number", label: "Port", min: 1, max: 65535, default: 465 },
  { name: "secure", type: "switch", label: "Use SSL/TLS (port 465)", hint: "Off for STARTTLS on port 587", default: true },
  { name: "user", type: "text", label: "Username / email", placeholder: "you@gmail.com", dir: "ltr", max: 160, autoComplete: "off" },
  { name: "pass", type: "password", label: "Password / app password", hint: "For Gmail create an App Password (Google Account → Security → 2-Step Verification → App passwords). Stored encrypted.", autoComplete: "new-password" },
  { name: "fromName", type: "text", label: "Sender name", placeholder: "Green Desert", max: 80 },
  { name: "fromEmail", type: "email", label: "Sender email (optional)", hint: "Defaults to the username", max: 160 },
];

const PRESETS = [
  ["Gmail", { host: "smtp.gmail.com", port: 465, secure: true }],
  ["Outlook / Office 365", { host: "smtp.office365.com", port: 587, secure: false }],
  ["Zoho", { host: "smtp.zoho.com", port: 465, secure: true }],
];

export function EmailTab({ settings }) {
  const t = useT();
  const [res, setRes] = useState(null);
  const [to, setTo] = useState("");
  const test = useMutation({
    mutationFn: () => api("/settings/email/test", { method: "POST", body: to ? { to } : {} }),
    onSuccess: (d) => setRes({ ok: true, text: t("Test email sent to {to}", { to: d.to }) }),
    onError: (e) => setRes({ ok: false, text: e.message }),
  });
  return (
    <div className="grid gap-5">
      <SectionForm section="contact" fields={receiverFields} title="Contact form receiver" description="Where messages from the website contact form are delivered." icon={FiMail} settings={settings} />
      <SectionForm
        section="smtp"
        fields={smtpFields}
        title="Email (SMTP)"
        description="Used to email contact messages and password-reset links."
        icon={FiSend}
        settings={settings}
        map={(s) => ({ ...toForm(smtpFields, s.smtp), pass: "" })}
        afterSave={() => setRes(null)}
      >
        {({ form }) => (
          <div className="mt-5 flex flex-col gap-4">
            <div>
              <div className="mb-2 text-[13px] font-semibold text-forest-deep">{t("Quick presets")}</div>
              <div className="flex flex-wrap gap-2">
                {PRESETS.map(([name, p]) => (
                  <Button key={name} size="sm" variant="outline" onClick={() => (form.set("host", p.host), form.set("port", p.port), form.set("secure", p.secure))}>
                    {name}
                  </Button>
                ))}
              </div>
              {settings?.smtp?.hasPass && <p className="m-0 mt-3 text-[13px] text-soft"><Badge tone="green">{t("Password saved")}</Badge> {t("Leave the password empty to keep it.")}</p>}
            </div>
            <div className="rounded-2xl border border-line bg-mist/60 p-4">
              <div className="mb-2 text-[13.5px] font-bold text-forest-deep">{t("Test the connection")}</div>
              <p className="m-0 mb-3 text-[13px] text-soft">{t("Save your settings first, then send a test email.")}</p>
              <div className="flex flex-wrap items-end gap-3">
                <Field label={t("Send test to (optional)")} className="min-w-[240px] flex-1">
                  <Input type="email" dir="ltr" value={to} onChange={(e) => setTo(e.target.value)} placeholder={settings?.contact?.receiverEmail || "you@example.com"} />
                </Field>
                <Button variant="leaf" icon={FiSend} loading={test.isPending} onClick={() => (setRes(null), test.mutate())}>{t("Send test email")}</Button>
              </div>
              <div className="mt-3"><ResultNote r={res} /></div>
            </div>
          </div>
        )}
      </SectionForm>
    </div>
  );
}

/* --------------------------------------------------------------- Telegram */
const VARS = ["name", "phone", "email", "subject", "message", "date", "lang"];
const tgFields = [
  { name: "enabled", type: "switch", label: "Send contact messages to Telegram", default: false },
  { name: "botToken", type: "password", label: "Bot token", hint: "From @BotFather, looks like 123456789:AAH…  Stored encrypted.", dir: "ltr", autoComplete: "new-password" },
  { name: "chatIds", type: "strings", label: "Chat IDs", dir: "ltr", placeholder: "-1001234567890", addLabel: "Add chat ID", hint: "Your user id, a group id (starts with -) or @channelname" },
  { name: "template", type: "textarea", label: "Message template", rows: 9, mono: true, max: 3000, dir: "ltr", hint: "HTML allowed: <b> <i> <code>. Variables are filled in automatically." },
];

function TelegramHelp() {
  const t = useT();
  const [open, setOpen] = useState(false);
  const steps = [
    t("In Telegram open @BotFather, send /newbot and follow the steps. Copy the token it gives you."),
    t("Paste the token below and press Save."),
    t("Open your new bot in Telegram and press Start (or add it to your group/channel as admin)."),
    t("Press “Detect chats” — your chat appears. Click it to add its ID."),
    t("Turn the switch on, Save, then press “Send test message”."),
  ];
  return (
    <div className="mb-5 rounded-2xl border border-line bg-mist/60">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex w-full cursor-pointer items-center justify-between border-0 bg-transparent px-4 py-3 text-start text-[14px] font-bold text-forest-deep">
        {t("How to set up the Telegram bot")} <FiChevronDown className={cx("transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <ol className="m-0 grid gap-1.5 px-9 pb-4 text-[13.5px] leading-6 text-body-muted">
          {steps.map((s) => <li key={s}>{s}</li>)}
        </ol>
      )}
    </div>
  );
}

export function TelegramTab({ settings }) {
  const t = useT();
  const toast = useToast();
  const [res, setRes] = useState(null);
  const [info, setInfo] = useState(null);
  const [preview, setPreview] = useState("");

  const test = useMutation({
    mutationFn: () => api("/settings/telegram/test", { method: "POST" }),
    onSuccess: () => setRes({ ok: true, text: t("Test message sent. Check Telegram.") }),
    onError: (e) => setRes({ ok: false, text: e.message }),
  });
  const detect = useMutation({
    mutationFn: () => api("/settings/telegram/info"),
    onSuccess: (d) => (setInfo(d), setRes(null)),
    onError: (e) => (setInfo(null), setRes({ ok: false, text: e.message })),
  });
  const previewM = useMutation({
    mutationFn: (template) => api("/settings/telegram/preview", { method: "POST", body: { template } }),
    onSuccess: (d) => setPreview(d.text),
    onError: (e) => toast.error(e.message),
  });

  return (
    <SectionForm
      section="telegram"
      fields={tgFields}
      title="Telegram bot"
      description="Get every contact-form message instantly in Telegram."
      icon={FiSend}
      settings={settings}
      map={(s) => ({ ...toForm(tgFields, s.telegram), botToken: "" })}
      afterSave={() => (setRes(null), setInfo(null))}
    >
      {({ form }) => (
        <div className="mt-5 flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[13px] font-semibold text-forest-deep">{t("Insert variable")}:</span>
            {VARS.map((v) => (
              <button key={v} type="button" onClick={() => form.set("template", `${form.value.template || ""}{{${v}}}`)} className="cursor-pointer rounded-full border border-line bg-white px-2.5 py-0.5 font-mono text-[12px] text-forest hover:border-leaf">
                {`{{${v}}}`}
              </button>
            ))}
            <Button size="sm" variant="outline" className="ms-auto" onClick={() => previewM.mutate(form.value.template || "")}>{t("Preview")}</Button>
          </div>
          {preview && <pre dir="auto" className="m-0 whitespace-pre-wrap rounded-2xl bg-[#E8F3DA] p-4 font-sans text-[14px] leading-6 text-[#10260C]">{preview.replace(/<[^>]+>/g, "")}</pre>}
          {settings?.telegram?.hasBotToken && <p className="m-0 text-[13px] text-soft"><Badge tone="green">{t("Token saved")}</Badge> <bdi dir="ltr">{settings.telegram.botTokenPreview}</bdi> — {t("leave empty to keep it.")}</p>}

          <TelegramHelp />

          <div className="rounded-2xl border border-line bg-mist/60 p-4">
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <Button variant="outline" icon={FiSearch} loading={detect.isPending} onClick={() => detect.mutate()}>{t("Detect chats")}</Button>
              <Button variant="leaf" icon={FiSend} loading={test.isPending} onClick={() => (setRes(null), test.mutate())}>{t("Send test message")}</Button>
              <span className="text-[12.5px] text-soft">{t("Save your settings first.")}</span>
            </div>
            {info && (
              <div className="mb-3 text-[13.5px]">
                <p className="m-0 mb-2 font-semibold text-forest-deep">{t("Bot")}: @{info.bot.username}</p>
                {info.chats.length === 0 ? (
                  <p className="m-0 text-soft">{t("No chats yet. Open the bot in Telegram, press Start, then try again.")}</p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {info.chats.map((c) => {
                      const has = (form.value.chatIds || []).includes(c.id);
                      return (
                        <button key={c.id} type="button" disabled={has} onClick={() => form.set("chatIds", [...(form.value.chatIds || []).filter(Boolean), c.id])} className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-line bg-white px-3 py-1.5 text-start hover:border-leaf disabled:cursor-default disabled:opacity-60">
                          {has ? <FiCheckCircle className="text-leaf-dark" /> : <FiPlus />}
                          <span><b>{c.title || c.type}</b> <bdi dir="ltr" className="text-soft">{c.id}</bdi></span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
            <ResultNote r={res} />
          </div>
        </div>
      )}
    </SectionForm>
  );
}
