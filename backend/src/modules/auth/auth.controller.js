import bcrypt from "bcryptjs";
import { Admin } from "./auth.model.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { ApiError, unauthorized, badRequest } from "../../utils/ApiError.js";
import { REFRESH_COOKIE, clearAuthCookies, setAuthCookies, verifyRefresh } from "../../utils/tokens.js";
import { randomToken, sha256 } from "../../utils/crypto.js";
import { env } from "../../config/env.js";
import { sendMail } from "../../utils/mailer.js";

const MAX_FAILS = 5;
const LOCK_MIN = 15;
// A valid bcrypt hash used to keep response time constant when the email is unknown.
const DUMMY_HASH = bcrypt.hashSync("dummy-password-for-timing", 10);

export const login = asyncHandler(async (req, res) => {
  const { email, password, remember } = req.body;
  const admin = await Admin.findOne({ email });
  const invalid = unauthorized("Invalid email or password");
  if (!admin) {
    await bcrypt.compare(password, DUMMY_HASH);
    throw invalid;
  }
  if (admin.lockUntil && admin.lockUntil > new Date()) {
    const mins = Math.ceil((admin.lockUntil - Date.now()) / 60000);
    throw new ApiError(429, `Account temporarily locked. Try again in ${mins} min.`);
  }
  const ok = await bcrypt.compare(password, admin.passwordHash);
  if (!ok) {
    admin.failedLogins += 1;
    if (admin.failedLogins >= MAX_FAILS) {
      admin.lockUntil = new Date(Date.now() + LOCK_MIN * 60000);
      admin.failedLogins = 0;
    }
    await admin.save();
    throw invalid;
  }
  admin.failedLogins = 0;
  admin.lockUntil = null;
  admin.lastLoginAt = new Date();
  await admin.save();
  setAuthCookies(res, admin, remember !== false);
  res.json({ admin });
});

export const refresh = asyncHandler(async (req, res) => {
  const token = req.cookies?.[REFRESH_COOKIE];
  if (!token) {
    clearAuthCookies(res);
    throw unauthorized("No session");
  }
  let payload;
  try {
    payload = verifyRefresh(token);
  } catch {
    clearAuthCookies(res);
    throw unauthorized("Session expired");
  }
  const admin = await Admin.findById(payload.sub);
  if (!admin || admin.tokenVersion !== payload.tv) {
    clearAuthCookies(res);
    throw unauthorized("Session expired");
  }
  setAuthCookies(res, admin, payload.r === 1);
  res.json({ admin });
});

export const logout = (_req, res) => {
  clearAuthCookies(res);
  res.json({ ok: true });
};

export const logoutAll = asyncHandler(async (req, res) => {
  req.admin.tokenVersion += 1;
  await req.admin.save();
  clearAuthCookies(res);
  res.json({ ok: true });
});

export const me = (req, res) => res.json({ admin: req.admin });

export const updateProfile = asyncHandler(async (req, res) => {
  const { name, email, currentPassword } = req.body;
  const admin = req.admin;
  if (email && email !== admin.email) {
    if (!currentPassword || !(await bcrypt.compare(currentPassword, admin.passwordHash)))
      throw badRequest("Current password is required to change the email", { currentPassword: "Incorrect password" });
    if (await Admin.exists({ email, _id: { $ne: admin._id } })) throw new ApiError(409, "Email already in use");
    admin.email = email;
  }
  if (name) admin.name = name;
  await admin.save();
  res.json({ admin });
});

export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const admin = req.admin;
  if (!(await bcrypt.compare(currentPassword, admin.passwordHash)))
    throw badRequest("Current password is incorrect", { currentPassword: "Current password is incorrect" });
  if (currentPassword === newPassword)
    throw badRequest("New password must be different", { newPassword: "Must differ from the current password" });
  admin.passwordHash = await bcrypt.hash(newPassword, 12);
  admin.tokenVersion += 1; // signs out every other session
  admin.resetTokenHash = "";
  admin.resetExpires = null;
  await admin.save();
  // keep this session alive, with the same "remember me" choice it was created with
  let remember = true;
  try {
    remember = verifyRefresh(req.cookies?.[REFRESH_COOKIE]).r === 1;
  } catch {
    /* no/invalid refresh cookie: keep the default */
  }
  setAuthCookies(res, admin, remember);
  res.json({ ok: true });
});

export const forgotPassword = asyncHandler(async (req, res) => {
  const admin = await Admin.findOne({ email: req.body.email });
  if (admin) {
    const token = randomToken(32);
    admin.resetTokenHash = sha256(token);
    admin.resetExpires = new Date(Date.now() + 30 * 60000);
    await admin.save();
    const link = `${env.clientUrl}/dashboard/reset-password?token=${token}`;
    // not awaited: the response time must not reveal whether the email exists
    sendMail({
        to: admin.email,
        subject: "Reset your Green Desert dashboard password",
        text: `Use this link to reset your password (valid for 30 minutes):\n${link}\n\nIf you did not request this, ignore this email.`,
        html: `<p>Use this link to reset your password (valid for 30 minutes):</p><p><a href="${link}">${link}</a></p><p>If you did not request this, ignore this email.</p>`,
      }).catch((e) => {
        console.warn("[auth] reset email failed:", e.message);
        if (!env.isProd) console.warn("[auth] DEV reset link:", link);
      });
  }
  // Same answer either way so registered emails can't be discovered.
  res.json({ ok: true });
});

export const resetPassword = asyncHandler(async (req, res) => {
  const { token, password } = req.body;
  const admin = await Admin.findOne({ resetTokenHash: sha256(token), resetExpires: { $gt: new Date() } });
  if (!admin) throw badRequest("Reset link is invalid or expired", { token: "Invalid or expired link" });
  admin.passwordHash = await bcrypt.hash(password, 12);
  admin.tokenVersion += 1;
  admin.resetTokenHash = "";
  admin.resetExpires = null;
  admin.failedLogins = 0;
  admin.lockUntil = null;
  await admin.save();
  clearAuthCookies(res);
  res.json({ ok: true });
});
