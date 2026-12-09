import mongoose from "mongoose";
import { z } from "zod";
import he from "he";
import { Router } from "express";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { requireAuth } from "../../middleware/auth.js";
import { contactLimiter } from "../../middleware/rateLimit.js";
import { notFound } from "../../utils/ApiError.js";
import { zId } from "../../utils/schemas.js";
import { Settings } from "../settings/settings.model.js";
import { sendMail } from "../../utils/mailer.js";
import { getTelegramConfig, renderTemplate, sendTelegram } from "../../utils/telegram.js";

const delivery = () => ({
  status: { type: String, enum: ["skipped", "pending", "sent", "failed"], default: "pending" },
  error: { type: String, default: "" },
  at: { type: Date, default: null },
});

const schema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    phone: { type: String, default: "", trim: true },
    email: { type: String, default: "", trim: true },
    subject: { type: String, default: "", trim: true },
    message: { type: String, required: true },
    lang: { type: String, default: "en" },
    read: { type: Boolean, default: false, index: true },
    ip: { type: String, default: "" },
    emailDelivery: delivery(),
    telegramDelivery: delivery(),
  },
  { timestamps: true },
);
schema.index({ createdAt: -1 });
export const Message = mongoose.model("Message", schema);

const submitSchema = z
  .object({
    name: z.string().trim().min(2, "Please enter your name").max(100),
    phone: z.string().trim().max(40).optional().default(""),
    email: z.union([z.literal(""), z.email("Invalid email")]).optional().default(""),
    subject: z.string().trim().max(150).optional().default(""),
    message: z.string().trim().min(5, "Please write a longer message").max(4000),
    lang: z.enum(["ar", "en"]).optional().default("en"),
    website: z.string().optional(), // honeypot — real users never fill this
  })
  .refine((v) => v.phone || v.email, { message: "Provide a phone number or an email", path: ["phone"] });

async function deliver(msg) {
  const settings = await Settings.getSingleton();
  const esc = (s) => he.escape(s || "—");
  const when = new Date(msg.createdAt).toUTCString();

  // ----- email -----
  const to = settings.contact.receiverEmail;
  if (!settings.smtp.enabled || !to) {
    msg.emailDelivery = { status: "skipped", error: !to ? "No receiver email set" : "SMTP disabled", at: new Date() };
  } else {
    try {
      await sendMail({
        to,
        replyTo: msg.email || undefined,
        subject: `New contact message: ${msg.subject || msg.name}`,
        text: `Name: ${msg.name}\nPhone: ${msg.phone}\nEmail: ${msg.email}\nSubject: ${msg.subject}\nLanguage: ${msg.lang}\n\n${msg.message}\n\n${when}`,
        html: `<h2>New contact message</h2><table cellpadding="6"><tr><td><b>Name</b></td><td>${esc(msg.name)}</td></tr><tr><td><b>Phone</b></td><td>${esc(msg.phone)}</td></tr><tr><td><b>Email</b></td><td>${esc(msg.email)}</td></tr><tr><td><b>Subject</b></td><td>${esc(msg.subject)}</td></tr><tr><td><b>Language</b></td><td>${esc(msg.lang)}</td></tr></table><p style="white-space:pre-wrap">${esc(msg.message)}</p><p style="color:#888">${when}</p>`,
      });
      msg.emailDelivery = { status: "sent", error: "", at: new Date() };
    } catch (e) {
      msg.emailDelivery = { status: "failed", error: String(e.message).slice(0, 300), at: new Date() };
    }
  }

  // ----- telegram -----
  const tg = settings.telegram;
  if (!tg.enabled || !tg.chatIds.length) {
    msg.telegramDelivery = { status: "skipped", error: !tg.enabled ? "Telegram disabled" : "No Telegram chat set", at: new Date() };
  } else {
    try {
      const cfg = await getTelegramConfig();
      const vars = Object.fromEntries(
        Object.entries({ name: msg.name, phone: msg.phone, email: msg.email, subject: msg.subject, message: String(msg.message).slice(0, 2500), date: when, lang: msg.lang }).map(([k, v]) => [k, esc(v)]),
      );
      await sendTelegram(renderTemplate(tg.template, vars), cfg);
      msg.telegramDelivery = { status: "sent", error: "", at: new Date() };
    } catch (e) {
      msg.telegramDelivery = { status: "failed", error: String(e.message).slice(0, 300), at: new Date() };
    }
  }
  await msg.save();
}

/* ---------------- public ---------------- */
export const publicRouter = Router();
publicRouter.post(
  "/",
  contactLimiter,
  asyncHandler(async (req, res) => {
    const data = submitSchema.parse(req.body);
    if (data.website) return res.status(201).json({ ok: true }); // bot: pretend success, store nothing
    const { website: _w, ...fields } = data;
    const msg = await Message.create({ ...fields, ip: req.ip });
    res.status(201).json({ ok: true });
    // Delivery runs after the response so the visitor never waits on SMTP / Telegram.
    deliver(msg).catch((e) => console.error("[messages] delivery crashed:", e));
  }),
);

/* ---------------- admin ---------------- */
export const router = Router();
router.use(requireAuth);

router.get(
  "/",
  asyncHandler(async (req, res) => {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 20));
    const filter = {};
    if (req.query.status === "unread") filter.read = false;
    if (req.query.status === "read") filter.read = true;
    const q = String(req.query.q || "").trim();
    if (q) {
      const rx = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
      filter.$or = [{ name: rx }, { email: rx }, { phone: rx }, { subject: rx }, { message: rx }];
    }
    const [items, total, unread] = await Promise.all([
      Message.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
      Message.countDocuments(filter),
      Message.countDocuments({ read: false }),
    ]);
    res.json({ items, total, unread, page, pages: Math.ceil(total / limit) });
  }),
);

router.get(
  "/unread-count",
  asyncHandler(async (_req, res) => res.json({ unread: await Message.countDocuments({ read: false }) })),
);

const bulkSchema = z.object({ ids: z.array(zId).min(1).max(200) });

router.post(
  "/bulk/read",
  asyncHandler(async (req, res) => {
    const { ids } = bulkSchema.parse(req.body);
    const read = req.body.read !== false;
    await Message.updateMany({ _id: { $in: ids } }, { $set: { read } });
    res.json({ ok: true });
  }),
);
router.post(
  "/bulk/delete",
  asyncHandler(async (req, res) => {
    const { ids } = bulkSchema.parse(req.body);
    await Message.deleteMany({ _id: { $in: ids } });
    res.json({ ok: true });
  }),
);

router.patch(
  "/:id/read",
  asyncHandler(async (req, res) => {
    const read = z.object({ read: z.boolean() }).parse(req.body).read;
    const doc = await Message.findByIdAndUpdate(req.params.id, { read }, { new: true });
    if (!doc) throw notFound();
    res.json({ item: doc });
  }),
);

router.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    const doc = await Message.findByIdAndDelete(req.params.id);
    if (!doc) throw notFound();
    res.json({ ok: true });
  }),
);

export default router;
