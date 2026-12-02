import bcrypt from "bcryptjs";
import { Admin } from "../modules/auth/auth.model.js";
import { env } from "./env.js";

// Creates the single admin from ADMIN_EMAIL / ADMIN_PASSWORD if none exists yet.
// It never overwrites an existing admin — change the password from the dashboard.
export async function ensureAdmin() {
  if (await Admin.countDocuments()) return;
  if (!env.adminEmail || !env.adminPassword) {
    console.warn("[admin] No admin exists and ADMIN_EMAIL / ADMIN_PASSWORD are not set. Set them in .env and restart.");
    return;
  }
  await Admin.create({
    email: env.adminEmail.toLowerCase(),
    name: env.adminName,
    passwordHash: await bcrypt.hash(env.adminPassword, 12),
  });
  console.log(`[admin] created admin account: ${env.adminEmail}`);
}
