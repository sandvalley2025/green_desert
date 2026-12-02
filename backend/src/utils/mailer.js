import nodemailer from "nodemailer";
import { Settings } from "../modules/settings/settings.model.js";
import { decrypt } from "./crypto.js";

export async function getMailConfig() {
  const s = await Settings.getSingleton();
  return s.smtp;
}

export async function sendMail({ to, subject, text, html, replyTo }) {
  const smtp = await getMailConfig();
  if (!smtp.enabled || !smtp.host || !smtp.user || !smtp.passEnc) {
    throw new Error("SMTP is not configured. Set it up in Dashboard → Settings → Email.");
  }
  const transport = nodemailer.createTransport({
    host: smtp.host,
    port: smtp.port,
    secure: !!smtp.secure,
    auth: { user: smtp.user, pass: decrypt(smtp.passEnc) },
    connectionTimeout: 12000,
    greetingTimeout: 12000,
    socketTimeout: 20000,
  });
  const fromEmail = smtp.fromEmail || smtp.user;
  const from = smtp.fromName ? `"${smtp.fromName.replace(/"/g, "")}" <${fromEmail}>` : fromEmail;
  return transport.sendMail({ from, to, subject, text, html, replyTo });
}
