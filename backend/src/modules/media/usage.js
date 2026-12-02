import mongoose from "mongoose";

// Every place a Media id can be referenced. Used to block deleting images that are in use.
// [modelName, [paths...]]
const REGISTRY = [
  ["Crop", ["image"]],
  ["Variety", ["image", "images"]],
  ["Partner", ["logo"]],
  ["Article", ["cover", "blocks.image", "blocks.images"]],
  ["Content", ["hero.image", "mission.background", "intro.image"]],
  ["Settings", ["general.logo", "general.favicon", "seo.ogImage"]],
];

export async function findUsage(mediaId) {
  const id = new mongoose.Types.ObjectId(mediaId);
  const used = [];
  for (const [model, paths] of REGISTRY) {
    let M;
    try {
      M = mongoose.model(model);
    } catch {
      continue;
    }
    const q = { $or: paths.map((p) => ({ [p]: id })) };
    const count = await M.countDocuments(q);
    if (count) used.push({ model, count });
  }
  return used;
}
