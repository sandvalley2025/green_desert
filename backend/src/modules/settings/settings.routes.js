import { Router } from "express";
import * as c from "./settings.controller.js";
import { requireAuth } from "../../middleware/auth.js";

const r = Router();
r.use(requireAuth);
r.get("/", c.get);
r.post("/email/test", c.testEmail);
r.post("/telegram/test", c.testTelegram);
r.get("/telegram/info", c.telegramInfo);
r.post("/telegram/preview", c.previewTemplate);
r.put("/:section", c.updateSection);
export default r;
