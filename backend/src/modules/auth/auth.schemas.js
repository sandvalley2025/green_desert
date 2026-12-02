import { z } from "zod";

export const password = z
  .string()
  .min(8, "At least 8 characters")
  .max(72, "At most 72 characters")
  .regex(/[A-Za-z]/, "Must contain a letter")
  .regex(/\d/, "Must contain a number");

export const loginSchema = z.object({ email: z.email().toLowerCase(), password: z.string().min(1).max(200), remember: z.boolean().optional() });
export const forgotSchema = z.object({ email: z.email().toLowerCase() });
export const resetSchema = z.object({ token: z.string().min(20).max(200), password });
export const changePasswordSchema = z.object({ currentPassword: z.string().min(1).max(200), newPassword: password });
export const profileSchema = z.object({
  name: z.string().trim().min(1).max(80).optional(),
  email: z.email().toLowerCase().optional(),
  currentPassword: z.string().max(200).optional(),
});
