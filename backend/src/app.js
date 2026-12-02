import express from "express";
import helmet from "helmet";
import cors from "cors";
import cookieParser from "cookie-parser";
import { env } from "./config/env.js";
import { UPLOAD_DIR } from "./utils/image.js";
import { errorHandler, notFoundHandler } from "./middleware/error.js";
import { apiLimiter } from "./middleware/rateLimit.js";

import authRoutes from "./modules/auth/auth.routes.js";
import settingsRoutes from "./modules/settings/settings.routes.js";
import contentRoutes from "./modules/content/content.js";
import cropsRoutes from "./modules/crops/crops.js";
import varietiesRoutes from "./modules/varieties/varieties.js";
import partnersRoutes from "./modules/partners/partners.js";
import branchesRoutes from "./modules/branches/branches.js";
import articlesRoutes from "./modules/articles/articles.js";
import mediaRoutes from "./modules/media/media.routes.js";
import messagesRoutes from "./modules/messages/messages.js";
import publicRoutes from "./modules/public/public.routes.js";

export function createApp() {
  const app = express();
  app.set("trust proxy", env.trustProxy);
  app.disable("x-powered-by");

  app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
  app.use(cors({ origin: [env.clientUrl], credentials: true }));
  app.use(cookieParser());
  app.use(express.json({ limit: "1mb" }));

  // Uploaded images: unique file names → safe to cache for a year.
  app.use(
    "/uploads",
    express.static(UPLOAD_DIR, {
      maxAge: "365d",
      immutable: true,
      index: false,
      dotfiles: "deny",
      setHeaders: (res) => res.setHeader("X-Content-Type-Options", "nosniff"),
    }),
  );

  app.get("/api/health", (_req, res) => res.json({ ok: true }));
  app.use("/api", apiLimiter);
  app.use("/api/public", publicRoutes);
  app.use("/api/auth", authRoutes);
  app.use("/api/settings", settingsRoutes);
  app.use("/api/content", contentRoutes);
  app.use("/api/crops", cropsRoutes);
  app.use("/api/varieties", varietiesRoutes);
  app.use("/api/partners", partnersRoutes);
  app.use("/api/branches", branchesRoutes);
  app.use("/api/articles", articlesRoutes);
  app.use("/api/media", mediaRoutes);
  app.use("/api/messages", messagesRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
