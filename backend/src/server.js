import { env, assertEnv } from "./config/env.js";
import { connectDB } from "./config/db.js";
import { ensureAdmin } from "./config/ensureAdmin.js";
import { createApp } from "./app.js";

async function main() {
  assertEnv();
  await connectDB();
  await ensureAdmin();
  createApp().listen(env.port, () => console.log(`[server] API on :${env.port} (${env.isProd ? "production" : "development"})`));
}

main().catch((e) => {
  console.error("[server] failed to start:", e);
  process.exit(1);
});
