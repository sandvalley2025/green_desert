"use client";

import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AnimatePresence, motion } from "framer-motion";
import { FiArrowDown, FiArrowUp, FiEdit2, FiInbox, FiPlus, FiSearch, FiTrash2 } from "react-icons/fi";
import { api, ApiError } from "@/lib/dash/api";
import { fetchList, listKey } from "@/lib/dash/queries";
import { emptyFor, payloadFor } from "@/lib/dash/utils";
import { FormFields, useFormState } from "./forms";
import { useLang, useT, useToast } from "./Providers";
import { Badge, Button, Card, EmptyState, Input, Modal, PageHeader, Select, Skeleton, Switch, useConfirm } from "./ui";

/** Debounce hook for search boxes */
export function useDebounced(value, ms = 300) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setV(value), ms);
    return () => clearTimeout(id);
  }, [value, ms]);
  return v;
}

export function RowThumb({ media, contain, fallback }) {
  const src = media?.files?.[0]?.url;
  return (
    <div className="grid h-16 w-20 flex-none place-items-center overflow-hidden rounded-xl bg-mist">
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" loading="lazy" className={contain ? "h-full w-full object-contain p-1.5" : "h-full w-full object-cover"} />
      ) : (
        <span className="text-xs font-bold text-soft/70">{fallback || "—"}</span>
      )}
    </div>
  );
}

/**
 * Generic CRUD page: list (search, filter, reorder, publish toggle) + modal form.
 * Props:
 *   intro      optional node above the list (the section's headings form)
 *   resource   API path segment ("varieties")      fields   form field specs
 *   renderItem (item, {lang,t}) => { thumb, title, subtitle, badges }
 *   filter     { param, label, resource, labelOf, getValue? } → select filled from another resource (value defaults to _id)
 *   refs       { optionsKey: { resource, label(item,lang), value } } → options for `select` fields
 */
export default function ResourcePage({ resource, intro, title, subtitle, singular, fields, renderItem, filter, refs = {}, reorder = true, searchable = true, hasPublish = true, defaults = {}, modalSize = "lg" }) {
  const t = useT();
  const { lang } = useLang();
  const toast = useToast();
  const confirm = useConfirm();
  const qc = useQueryClient();

  const [search, setSearch] = useState("");
  const [filterVal, setFilterVal] = useState("");
  const q = useDebounced(search);
  const params = { limit: 200, ...(q ? { q } : {}), ...(filter && filterVal ? { [filter.param]: filterVal } : {}) };
  const filtered = !!q || !!filterVal;

  const list = useQuery({ queryKey: listKey(resource, params), queryFn: () => fetchList(resource, params), placeholderData: (p) => p });

  // option sources for selects / filters (served from cache after the first visit)
  const refData = Object.fromEntries(
    Object.entries({ ...refs, ...(filter?.resource ? { __filter: { resource: filter.resource, label: filter.labelOf, value: filter.getValue } } : {}) }).map(([k, r]) => [
      k,
      // eslint-disable-next-line react-hooks/rules-of-hooks
      useQuery({ queryKey: listKey(r.resource, { limit: 200 }), queryFn: () => fetchList(r.resource, { limit: 200 }), staleTime: 5 * 60_000 }),
    ]),
  );
  const options = {};
  for (const [k, r] of Object.entries({ ...refs, __filter: filter && { label: filter.labelOf, value: filter.getValue } })) {
    if (!r) continue;
    options[k] = (refData[k]?.data?.items || []).map((it) => ({ value: r.value ? r.value(it) : it._id, label: r.label(it, lang), raw: true }));
  }

  /* ---------- modal form ---------- */
  const [editing, setEditing] = useState(null); // null | "new" | item
  const form = useFormState({});
  const open = (item) => {
    form.reset(item === "new" ? { ...emptyFor(fields), ...defaults } : Object.fromEntries(fields.map((f) => [f.name, item[f.name] ?? emptyFor([f])[f.name]])));
    setEditing(item);
  };

  const save = useMutation({
    mutationFn: () => {
      const body = payloadFor(fields, form.value);
      return editing === "new" ? api(`/${resource}`, { method: "POST", body }) : api(`/${resource}/${editing._id}`, { method: "PUT", body });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [resource] });
      qc.invalidateQueries({ queryKey: ["overview"] });
      toast.success(editing === "new" ? t("{name} created", { name: t(singular) }) : t("Changes saved"));
      setEditing(null);
    },
    onError: (e) => {
      if (e instanceof ApiError && e.errors) form.setErrors(e.errors);
      toast.error(e.message === "Validation failed" ? t("Please fix the highlighted fields") : t(e.message));
    },
  });

  const remove = useMutation({
    mutationFn: (item) => api(`/${resource}/${item._id}`, { method: "DELETE" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [resource] });
      qc.invalidateQueries({ queryKey: ["overview"] });
      toast.success(t("Deleted"));
    },
    onError: (e) => toast.error(t(e.message)),
  });

  const patch = useMutation({
    mutationFn: ({ item, data }) => api(`/${resource}/${item._id}`, { method: "PUT", body: data }),
    onMutate: async ({ item, data }) => {
      await qc.cancelQueries({ queryKey: [resource] });
      const prev = qc.getQueriesData({ queryKey: [resource] });
      qc.setQueriesData({ queryKey: [resource, "list"] }, (old) => old && { ...old, items: old.items.map((i) => (i._id === item._id ? { ...i, ...data } : i)) });
      return { prev };
    },
    onError: (e, _v, ctx) => {
      ctx?.prev.forEach(([key, data]) => qc.setQueryData(key, data));
      toast.error(t(e.message));
    },
    onSettled: () => qc.invalidateQueries({ queryKey: [resource] }),
  });

  const move = useMutation({
    mutationFn: (ids) => api(`/${resource}/reorder`, { method: "POST", body: { ids } }),
    onMutate: async (ids) => {
      await qc.cancelQueries({ queryKey: [resource] });
      const prev = qc.getQueriesData({ queryKey: [resource] });
      qc.setQueriesData({ queryKey: [resource, "list"] }, (old) => old && { ...old, items: ids.map((id) => old.items.find((i) => i._id === id)).filter(Boolean) });
      return { prev };
    },
    onError: (e, _v, ctx) => {
      ctx?.prev.forEach(([key, data]) => qc.setQueryData(key, data));
      toast.error(t(e.message));
    },
    onSettled: () => qc.invalidateQueries({ queryKey: [resource] }),
  });

  const items = list.data?.items || [];
  const shift = (i, d) => {
    const ids = items.map((x) => x._id);
    const j = i + d;
    if (j < 0 || j >= ids.length) return;
    [ids[i], ids[j]] = [ids[j], ids[i]];
    move.mutate(ids);
  };

  async function askDelete(item, label) {
    const ok = await confirm({ message: t("Delete “{name}”? This cannot be undone.", { name: label }) });
    if (ok) remove.mutate(item);
  }

  return (
    <div>
      <PageHeader
        title={t(title)}
        subtitle={subtitle ? t(subtitle) : undefined}
        actions={
          <Button icon={FiPlus} onClick={() => open("new")}>
            {t("Add {name}", { name: t(singular) })}
          </Button>
        }
      />

      {intro && <div className="mb-6">{intro}</div>}

      {(searchable || filter) && (
        <div className="mb-5 flex flex-wrap items-center gap-3">
          {searchable && (
            <div className="relative w-full max-w-sm">
              <FiSearch className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-soft" size={16} />
              <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t("Search…")} className="ps-10" aria-label={t("Search")} />
            </div>
          )}
          {filter && (
            <Select value={filterVal} onChange={(e) => setFilterVal(e.target.value)} className="max-w-[220px]" aria-label={t(filter.label)}>
              <option value="">{t(filter.all || "All")}</option>
              {(options.__filter || []).map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </Select>
          )}
          <span className="ms-auto text-sm text-soft">{t("{n} items", { n: list.data?.total ?? 0 })}</span>
        </div>
      )}

      {list.isPending ? (
        <div className="grid gap-3">{Array.from({ length: 5 }, (_, i) => <Skeleton key={i} className="h-24" />)}</div>
      ) : list.isError ? (
        <Card className="p-6 text-center text-red-700">{t(list.error.message)}</Card>
      ) : items.length === 0 ? (
        <EmptyState icon={FiInbox} title={t("Nothing here yet")} text={filtered ? t("No results match your search.") : undefined} action={!filtered && <Button icon={FiPlus} onClick={() => open("new")}>{t("Add {name}", { name: t(singular) })}</Button>} />
      ) : (
        <div className="grid gap-3">
          <AnimatePresence initial={false}>
            {items.map((item, i) => {
              const r = renderItem(item, { lang, t });
              return (
                <motion.div key={item._id} layout="position" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.98 }} transition={{ duration: 0.2 }}>
                  <Card className="flex flex-wrap items-center gap-x-4 gap-y-3 p-3.5 sm:flex-nowrap">
                    {r.thumb}
                    <button type="button" onClick={() => open(item)} className="min-w-0 flex-1 cursor-pointer border-0 bg-transparent p-0 text-start">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="truncate font-heading text-[16px] font-bold text-forest-deep">{r.title || "—"}</span>
                        {r.badges}
                        {hasPublish && item.published === false && <Badge tone="yellow">{t("Draft")}</Badge>}
                      </div>
                      {r.subtitle && <div className="mt-0.5 line-clamp-2 text-[13.5px] text-soft">{r.subtitle}</div>}
                    </button>
                    <div className="flex flex-none items-center gap-1.5">
                      {hasPublish && (
                        <div className="me-2 flex items-center gap-2" title={t("Published")}>
                          <Switch checked={item.published !== false} onChange={(v) => patch.mutate({ item, data: { published: v } })} label={t("Published")} />
                        </div>
                      )}
                      {reorder && (
                        <>
                          <Button variant="ghost" size="icon" aria-label={t("Move up")} disabled={filtered || i === 0 || move.isPending} onClick={() => shift(i, -1)}><FiArrowUp size={16} /></Button>
                          <Button variant="ghost" size="icon" aria-label={t("Move down")} disabled={filtered || i === items.length - 1 || move.isPending} onClick={() => shift(i, 1)}><FiArrowDown size={16} /></Button>
                        </>
                      )}
                      <Button variant="outline" size="icon" aria-label={t("Edit")} onClick={() => open(item)}><FiEdit2 size={15} /></Button>
                      <Button variant="dangerOutline" size="icon" aria-label={t("Delete")} onClick={() => askDelete(item, r.title)}><FiTrash2 size={15} /></Button>
                    </div>
                  </Card>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}

      <Modal
        open={!!editing}
        onClose={() => !save.isPending && setEditing(null)}
        title={editing === "new" ? t("New {name}", { name: t(singular) }) : t("Edit {name}", { name: t(singular) })}
        size={modalSize}
        footer={
          <>
            <Button variant="outline" onClick={() => setEditing(null)} disabled={save.isPending}>{t("Cancel")}</Button>
            <Button loading={save.isPending} onClick={() => save.mutate()}>{t("Save")}</Button>
          </>
        }
      >
        <FormFields fields={fields} form={form} ctx={{ options }} />
      </Modal>
    </div>
  );
}
