import multer from "multer";
import { env } from "../config/env.js";
import { badRequest } from "../utils/ApiError.js";

// Memory storage: the buffer is decoded + re-encoded by sharp, so the original is never written to disk.
export const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: env.maxUploadMb * 1024 * 1024, files: 10 },
  fileFilter: (_req, file, cb) => {
    if (!/^image\/(jpeg|png|webp|avif)$/.test(file.mimetype)) return cb(badRequest("Only JPG, PNG, WebP or AVIF images are allowed"));
    cb(null, true);
  },
});
