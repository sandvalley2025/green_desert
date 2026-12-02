import { z } from "zod";
import he from "he";
import { Settings } from "./settings.model.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { badRequest, notFound } from "../../utils/ApiError.js";
import { encrypt, decrypt } from "../../utils/crypto.js";
import { revalidateFrontend } from "../../utils/revalidate.js";
import { sendMail } from "../../utils/mailer.js";
import { getTelegramConfig, renderTemplate, sendTelegram, telegramChats, telegramMe } from "../../utils/telegram.js";
import { zL, zMedia } from "../../utils/schemas.js";

const url = z.union([z.literal(""), z.string().trim().url().max(300)]);
const str = (n = 200) => z.string().trim().max(n);

export const sectionSchemas = {
  general: z.object({
    siteName: zL(120).optional(),
    tagline: zL(300).optional(),
    logo: zMedia.optional(),
    favicon: zMedia.optional(),
    phones: z.array(str(40)).max(10).optional(),
    emails: z.array(z.union([z.literal(""), z.email()])).max(10).optional(),
    address: zL(300).optional(),
    social: z
      .object({ facebook: url, instagram: url, youtube: url, whatsapp: str(60), x: url, linkedin: url, tiktok: url })
      .partial()
      .optional(),
  }),
  contact: z.object({ receiverEmail: z.union([z.literal(""), z.email()]) }),
  seo: z.object({
    defaultTitle: zL(120).optional(),
    defaultDescription: zL(320).optional(),
    keywords: zL(300).optional(),
    ogImage: zMedia.optional(),
    robotsIndex: z.boolean().optional(),
  }),
  pixels: z.object({
    enabled: z.boolean().optional(),
    metaPixelId: z.string().trim().regex(/^\d{0,30}$/, "Pixel ID must be numeric").optional(),
    ga4Id: z.string().trim().regex(/^(|G-[A-Z0-9]{4,20})$/i, "Format: G-XXXXXXXXXX").optional(),
    gtmId: z.string().trim().regex(/^(|GTM-[A-Z0-9]{4,20})$/i, "Format: GTM-XXXXXXX").optional(),
    customHeadScript: z.string().max(20000).optional(),
  }),
  smtp: z.object({
    enabled: z.boolean().optional(),
    host: str(120).optional(),
    port: z.number().int().min(1).max(65535).optional(),
    secure: z.boolean().optional(),
    user: str(160).optional(),
    pass: z.string().max(200).optional(), // empty = keep existing
    fromName: str(80).optional(),
    fromEmail: z.union([z.literal(""), z.email()]).optional(),
  }),
  telegram: z.object({
    enabled: z.boolean().optional(),
    botToken: z.string().trim().max(200).optional(), // empty = keep existing
    chatIds: z.array(z.string().trim().regex(/^(-?\d{3,20}|@[A-Za-z0-9_]{4,64})$/, "Invalid chat id")).max(10).optional(),
    template: z.string().max(3000).optional(),
  }),
};

// Never leak secrets: only report whether they are set.
export function publicView(doc) {
  const o = doc.toJSON();
  o.smtp.hasPass = !!o.smtp.passEnc;
  delete o.smtp.passEnc;
  o.telegram.hasBotToken = !!o.telegram.botTokenEnc;
  o.telegram.botTokenPreview = o.telegram.botTokenEnc ? maskToken(decrypt(o.telegram.botTokenEnc)) : "";
  delete o.telegram.botTokenEnc;
  delete o.__v;
  return o;
}
const maskToken = (t) => (t ? `${t.split(":")[0]}:••••••••${t.slice(-4)}` : "");

export const get = asyncHandler(async (_req, res) => {
  const doc = await Settings.getSingleton();
  await doc.populate(["general.logo", "general.favicon", "seo.ogImage"]);
  res.json({ settings: publicView(doc) });
});

export const updateSection = asyncHandler(async (req, res) => {
  const { section } = req.params;
  const schema = sectionSchemas[section];
  if (!schema) throw notFound("Unknown settings section");
  const data = schema.parse(req.body);
  const doc = await Settings.getSingleton();

  if (section === "smtp") {
    const { pass, ...rest } = data;
    Object.assign(doc.smtp, rest);
    if (pass) doc.smtp.passEnc = encrypt(pass);
  } else if (section === "telegram") {
    const { botToken, ...rest } = data;
    Object.assign(doc.telegram, rest);
    if (botToken) doc.telegram.botTokenEnc = encrypt(botToken);
  } else {
    for (const [k, v] of Object.entries(data)) {
      if (v === undefined) continue;
      doc.set(`${section}.${k}`, v);
    }
  }
  await doc.save();
  await doc.populate(["general.logo", "general.favicon", "seo.ogImage"]);
  revalidateFrontend(["site"]);
  res.json({ settings: publicView(doc) });
});

export const testEmail = asyncHandler(async (req, res) => {
  const doc = await Settings.getSingleton();
  const to = req.body?.to || doc.contact.receiverEmail || doc.smtp.user;
  if (!to) throw badRequest("Set the receiver email first");
  try {
    await sendMail({
      to,
      subject: "Green Desert — SMTP test",
      text: "Your SMTP settings work. Contact-form messages will be delivered to this address.",
      html: "<p>✅ Your SMTP settings work.</p><p>Contact-form messages will be delivered to this address.</p>",
    });
  } catch (e) {
    throw badRequest(`Email failed: ${e.message}`);
  }
  res.json({ ok: true, to });
});

export const testTelegram = asyncHandler(async (_req, res) => {
  const cfg = await getTelegramConfig();
  try {
    const out = await sendTelegram("✅ <b>Green Desert</b> — Telegram bot connected. Contact messages will arrive here.", { ...cfg, enabled: true });
    res.json({ ok: true, ...out });
  } catch (e) {
    throw badRequest(`Telegram failed: ${e.message}`);
  }
});

export const telegramInfo = asyncHandler(async (_req, res) => {
  const cfg = await getTelegramConfig();
  if (!cfg.token) throw badRequest("Save the bot token first");
  try {
    const [bot, chats] = await Promise.all([telegramMe(cfg.token), telegramChats(cfg.token)]);
    res.json({ bot: { username: bot.username, name: bot.first_name }, chats });
  } catch (e) {
    throw badRequest(`Telegram failed: ${e.message}`);
  }
});

export const previewTemplate = (req, res) => {
  const tpl = String(req.body?.template || "");
  const sample = { name: "Ahmed Ali", phone: "010 1234 5678", email: "ahmed@example.com", subject: "Cucumber seeds", message: "Hello, I need more information…", date: new Date().toLocaleString() };
  res.json({ text: renderTemplate(tpl, Object.fromEntries(Object.entries(sample).map(([k, v]) => [k, he.escape(v)]))) });
};
