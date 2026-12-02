import { Router } from "express";
import * as c from "./auth.controller.js";
import { validate } from "../../middleware/validate.js";
import { requireAuth } from "../../middleware/auth.js";
import { forgotLimiter, loginLimiter } from "../../middleware/rateLimit.js";
import { changePasswordSchema, forgotSchema, loginSchema, profileSchema, resetSchema } from "./auth.schemas.js";

const r = Router();
r.post("/login", loginLimiter, validate(loginSchema), c.login);
r.post("/refresh", c.refresh);
r.post("/logout", c.logout);
r.post("/forgot-password", forgotLimiter, validate(forgotSchema), c.forgotPassword);
r.post("/reset-password", forgotLimiter, validate(resetSchema), c.resetPassword);
r.get("/me", requireAuth, c.me);
r.patch("/profile", requireAuth, validate(profileSchema), c.updateProfile);
r.post("/change-password", requireAuth, validate(changePasswordSchema), c.changePassword);
r.post("/logout-all", requireAuth, c.logoutAll);
export default r;
