import { Router } from "express";
import * as c from "./media.controller.js";
import { requireAuth } from "../../middleware/auth.js";
import { upload } from "../../middleware/upload.js";
import { validate } from "../../middleware/validate.js";

const r = Router();
r.use(requireAuth);
r.get("/", c.list);
r.post("/", upload.array("files", 10), c.upload);
r.patch("/:id", validate(c.altSchema), c.updateAlt);
r.put("/:id/file", upload.single("file"), c.replace);
r.get("/:id/usage", c.usage);
r.delete("/:id", c.remove);
export default r;
