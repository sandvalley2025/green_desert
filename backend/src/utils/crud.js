import { Router } from "express";
import { z } from "zod";
import { asyncHandler } from "./asyncHandler.js";
import { notFound } from "./ApiError.js";
import { revalidateFrontend } from "./revalidate.js";
import { requireAuth } from "../middleware/auth.js";
import { zId } from "./schemas.js";

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Builds an authenticated REST router for a model:
 *   GET /  (page, limit, q, published, + custom filters)   GET /:id
 *   POST /   PUT /:id   DELETE /:id   POST /reorder {ids}
 */
export function crudRouter({
  Model,
  createSchema,
  updateSchema,
  populate = [],
  searchFields = [],
  filters = {}, // { queryParam: (value) => mongoFilterFragment }
  sort = { order: 1, createdAt: -1 },
  tags = ["site"],
  hasOrder = true,
  beforeDelete,
  prepare, // async (data, existingDoc|null) => data
}) {
  const r = Router();
  r.use(requireAuth);
  const touch = () => revalidateFrontend(tags);

  r.get(
    "/",
    asyncHandler(async (req, res) => {
      const page = Math.max(1, parseInt(req.query.page) || 1);
      const limit = Math.min(200, Math.max(1, parseInt(req.query.limit) || 50));
      const filter = {};
      const q = String(req.query.q || "").trim();
      if (q && searchFields.length) filter.$or = searchFields.map((f) => ({ [f]: new RegExp(esc(q), "i") }));
      if (req.query.published === "true") filter.published = true;
      if (req.query.published === "false") filter.published = false;
      for (const [param, fn] of Object.entries(filters)) {
        if (req.query[param]) Object.assign(filter, fn(String(req.query[param])));
      }
      const [items, total] = await Promise.all([
        Model.find(filter).sort(sort).skip((page - 1) * limit).limit(limit).populate(populate),
        Model.countDocuments(filter),
      ]);
      res.json({ items, total, page, pages: Math.ceil(total / limit) });
    }),
  );

  if (hasOrder) {
    r.post(
      "/reorder",
      asyncHandler(async (req, res) => {
        const { ids } = z.object({ ids: z.array(zId).max(500) }).parse(req.body);
        await Model.bulkWrite(ids.map((id, i) => ({ updateOne: { filter: { _id: id }, update: { $set: { order: i } } } })));
        touch();
        res.json({ ok: true });
      }),
    );
  }

  r.get(
    "/:id",
    asyncHandler(async (req, res) => {
      const doc = await Model.findById(req.params.id).populate(populate);
      if (!doc) throw notFound();
      res.json({ item: doc });
    }),
  );

  r.post(
    "/",
    asyncHandler(async (req, res) => {
      let data = createSchema.parse(req.body);
      if (prepare) data = await prepare(data, null);
      if (hasOrder && data.order === undefined) {
        const last = await Model.findOne().sort({ order: -1 }).select("order");
        data.order = last ? (last.order ?? 0) + 1 : 0;
      }
      const doc = await Model.create(data);
      await doc.populate(populate);
      touch();
      res.status(201).json({ item: doc });
    }),
  );

  r.put(
    "/:id",
    asyncHandler(async (req, res) => {
      let data = (updateSchema || createSchema.partial()).parse(req.body);
      const doc = await Model.findById(req.params.id);
      if (!doc) throw notFound();
      if (prepare) data = await prepare(data, doc);
      doc.set(data);
      await doc.save();
      await doc.populate(populate);
      touch();
      res.json({ item: doc });
    }),
  );

  r.delete(
    "/:id",
    asyncHandler(async (req, res) => {
      const doc = await Model.findById(req.params.id);
      if (!doc) throw notFound();
      if (beforeDelete) await beforeDelete(doc);
      await doc.deleteOne();
      touch();
      res.json({ ok: true });
    }),
  );

  return r;
}
