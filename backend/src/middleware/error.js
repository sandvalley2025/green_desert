import { ApiError } from "../utils/ApiError.js";
import { ZodError } from "zod";
import { env } from "../config/env.js";

export const notFoundHandler = (req, res) => res.status(404).json({ message: "Route not found" });

export function errorHandler(err, req, res, _next) {
  if (err instanceof ZodError) {
    const errors = {};
    for (const i of err.issues) errors[i.path.join(".") || "_"] = i.message;
    return res.status(400).json({ message: "Validation failed", errors });
  }
  if (err instanceof ApiError) return res.status(err.status).json({ message: err.message, errors: err.errors });
  if (err?.name === "CastError") return res.status(400).json({ message: "Invalid id" });
  if (err?.name === "ValidationError") {
    const errors = {};
    for (const [k, v] of Object.entries(err.errors || {})) errors[k] = v.message;
    return res.status(400).json({ message: "Validation failed", errors });
  }
  if (err?.code === 11000) return res.status(409).json({ message: "Duplicate value", errors: err.keyValue });
  if (err?.name === "MulterError") {
    const msg = err.code === "LIMIT_FILE_SIZE" ? `File too large (max ${env.maxUploadMb}MB)` : err.message;
    return res.status(400).json({ message: msg });
  }
  if (err?.type === "entity.parse.failed") return res.status(400).json({ message: "Invalid JSON" });
  console.error("[error]", err);
  res.status(500).json({ message: env.isProd ? "Internal server error" : err.message });
}
