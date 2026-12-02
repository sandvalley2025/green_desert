import mongoose from "mongoose";
import { env } from "./env.js";

// Atlas can be slow to answer from some networks; retry a few times before giving up.
export async function connectDB(retries = 5) {
  mongoose.set("strictQuery", true);
  for (let attempt = 1; ; attempt++) {
    try {
      await mongoose.connect(env.mongoUri, { serverSelectionTimeoutMS: 15000 });
      console.log(`[db] connected: ${mongoose.connection.host}/${mongoose.connection.name}`);
      return;
    } catch (e) {
      if (attempt >= retries) throw e;
      console.warn(`[db] connection attempt ${attempt}/${retries} failed (${e.name}). Retrying…`);
      await new Promise((r) => setTimeout(r, 2000 * attempt));
    }
  }
}
