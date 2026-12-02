import mongoose from "mongoose";
import { L, mediaRef } from "../../utils/schemas.js";

const S = (d = "") => ({ type: String, default: d, trim: true });

export const DEFAULT_TELEGRAM_TEMPLATE =
  "📩 <b>New contact message</b>\n\n👤 <b>Name:</b> {{name}}\n📞 <b>Phone:</b> {{phone}}\n✉️ <b>Email:</b> {{email}}\n📌 <b>Subject:</b> {{subject}}\n\n{{message}}\n\n🕒 {{date}}";

const settingsSchema = new mongoose.Schema(
  {
    key: { type: String, default: "main", unique: true },
    general: {
      siteName: L(),
      tagline: L(),
      logo: mediaRef(),
      favicon: mediaRef(),
      phones: { type: [String], default: [] },
      emails: { type: [String], default: [] },
      address: L(),
      social: {
        facebook: S(),
        instagram: S(),
        youtube: S(),
        whatsapp: S(),
        x: S(),
        linkedin: S(),
        tiktok: S(),
      },
    },
    contact: {
      receiverEmail: S(), // where contact-form emails are delivered
    },
    seo: {
      defaultTitle: L(),
      defaultDescription: L(),
      keywords: L(),
      ogImage: mediaRef(),
      robotsIndex: { type: Boolean, default: true },
    },
    pixels: {
      enabled: { type: Boolean, default: true },
      metaPixelId: S(),
      ga4Id: S(),
      gtmId: S(),
      customHeadScript: { type: String, default: "" },
    },
    smtp: {
      enabled: { type: Boolean, default: false },
      host: S(),
      port: { type: Number, default: 465 },
      secure: { type: Boolean, default: true },
      user: S(),
      passEnc: { type: String, default: "" },
      fromName: S(),
      fromEmail: S(),
    },
    telegram: {
      enabled: { type: Boolean, default: false },
      botTokenEnc: { type: String, default: "" },
      chatIds: { type: [String], default: [] },
      template: { type: String, default: DEFAULT_TELEGRAM_TEMPLATE },
    },
  },
  { timestamps: true, minimize: false },
);

settingsSchema.statics.getSingleton = async function () {
  let doc = await this.findOne({ key: "main" });
  if (!doc) doc = await this.create({ key: "main" });
  return doc;
};

export const Settings = mongoose.model("Settings", settingsSchema);
