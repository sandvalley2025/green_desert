"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AnimatePresence, motion } from "framer-motion";
import { FiCheckSquare, FiChevronDown, FiInbox, FiMail, FiPhone, FiSearch, FiSend, FiSquare, FiTrash2 } from "react-icons/fi";
import { api } from "@/lib/dash/api";
import { fmtDateTime } from "@/lib/dash/utils";
import { Badge, Button, Card, EmptyState, Input, PageHeader, Skeleton, Tabs, cx, useConfirm } from "@/components/dashboard/ui";
import { useDebounced } from "@/components/dashboard/ResourcePage";
import { useLang, useT, useToast } from "@/components/dashboard/Providers";

const TONE = { sent: "green", failed: "red", skipped: "gray", pending: "yellow" };

function Delivery({ label, d }) {
  const t = useT();
  if (!d) return null;
  return (
    <span title={d.error ? t(d.error) : ""} className="inline-flex items-center gap-1">
      <span className="text-soft">{label}</span>
      <Badge tone={TONE[d.status]}>{t(d.status)}</Badge>
    </span>
  );
}

export default function MessagesPage() {
  const t = useT();
  const { lang } = useLang();
  const toast = useToast();
  const confirm = useConfirm();
  const qc = useQueryClient();
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const q = useDebounced(search);
  const [open, setOpen] = useState(null);
  const [sel, setSel] = useState([]);
  const resetView = () => (setPage(1), setSel([]));

  const params = { page, limit: 20, ...(status !== "all" ? { status } : {}), ...(q ? { q } : {}) };
  const { data, isPending, isFetching } = useQuery({
    queryKey: ["messages", "list", params],
    queryFn: () => api(`/messages?${new URLSearchParams(params)}`),
    placeholderData: (p) => p,
    refetchInterval: 60_000,
  });
  const items = data?.items || [];
  const refresh = () => qc.invalidateQueries({ queryKey: ["messages"] });

  const setRead = useMutation({
    mutationFn: ({ id, read }) => api(`/messages/${id}/read`, { method: "PATCH", body: { read } }),
    onMutate: ({ id, read }) => {
      qc.setQueriesData({ queryKey: ["messages", "list"] }, (old) => old && { ...old, items: old.items.map((m) => (m._id === id ? { ...m, read } : m)) });
      qc.setQueryData(["messages", "unread"], (o) => (o ? { unread: Math.max(0, o.unread + (read ? -1 : 1)) } : o));
    },
    onError: (e) => toast.error(t(e.message)),
    onSettled: refresh,
  });
  const bulkRead = useMutation({
    mutationFn: ({ ids, read }) => api("/messages/bulk/read", { method: "POST", body: { ids, read } }),
    onSuccess: () => (setSel([]), refresh()),
    onError: (e) => toast.error(t(e.message)),
  });
  const del = useMutation({
    mutationFn: (ids) => (ids.length === 1 ? api(`/messages/${ids[0]}`, { method: "DELETE" }) : api("/messages/bulk/delete", { method: "POST", body: { ids } })),
    onSuccess: () => (setSel([]), refresh(), toast.success(t("Deleted"))),
    onError: (e) => toast.error(t(e.message)),
  });

  const allOn = items.length > 0 && items.every((m) => sel.includes(m._id));
  const toggleOpen = (m) => {
    setOpen((o) => (o === m._id ? null : m._id));
    if (!m.read) setRead.mutate({ id: m._id, read: true });
  };
  const askDelete = async (ids) => (await confirm({ message: ids.length > 1 ? t("Delete {n} messages?", { n: ids.length }) : t("Delete this message?") })) && del.mutate(ids);

  const tabs = useMemo(
    () => [
      { id: "all", label: t("All") },
      { id: "unread", label: t("Unread"), badge: data?.unread || 0 },
      { id: "read", label: t("Read") },
    ],
    [t, data?.unread],
  );

  return (
    <div>
      <PageHeader title={t("Messages")} subtitle={t("Messages sent from the website contact form.")} />
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Tabs tabs={tabs} value={status} onChange={(s) => (setStatus(s), resetView())} />
        <div className="relative ms-auto w-full max-w-xs">
          <FiSearch className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-soft" size={16} />
          <Input value={search} onChange={(e) => (setSearch(e.target.value), resetView())} placeholder={t("Search messages…")} className="ps-10" aria-label={t("Search")} />
        </div>
      </div>

      {sel.length > 0 && (
        <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} className="mb-3 flex flex-wrap items-center gap-2 rounded-2xl bg-forest px-4 py-2.5 text-white">
          <span className="me-auto text-sm font-semibold">{t("{n} selected", { n: sel.length })}</span>
          <Button size="sm" variant="leaf" onClick={() => bulkRead.mutate({ ids: sel, read: true })}>{t("Mark as read")}</Button>
          <Button size="sm" variant="outline" onClick={() => bulkRead.mutate({ ids: sel, read: false })}>{t("Mark as unread")}</Button>
          <Button size="sm" variant="danger" icon={FiTrash2} onClick={() => askDelete(sel)}>{t("Delete")}</Button>
        </motion.div>
      )}

      {isPending ? (
        <div className="grid gap-3">{Array.from({ length: 5 }, (_, i) => <Skeleton key={i} className="h-24" />)}</div>
      ) : items.length === 0 ? (
        <EmptyState icon={FiInbox} title={t("No messages")} text={status === "all" && !q ? t("When visitors use the contact form, their messages appear here.") : t("No results match your filters.")} />
      ) : (
        <div className={cx("grid gap-3 transition-opacity", isFetching && "opacity-70")}>
          <button type="button" onClick={() => setSel(allOn ? [] : items.map((m) => m._id))} className="flex w-fit cursor-pointer items-center gap-2 border-0 bg-transparent px-1 text-[13px] font-semibold text-forest-deep">
            {allOn ? <FiCheckSquare size={17} className="text-leaf-dark" /> : <FiSquare size={17} />} {t("Select all on this page")}
          </button>
          {items.map((m) => {
            const isOpen = open === m._id;
            const picked = sel.includes(m._id);
            return (
              <Card key={m._id} className={cx("overflow-hidden transition-colors", !m.read && "border-leaf/60 bg-[#FBFDF6]", picked && "ring-2 ring-leaf/50")}>
                <div className="flex items-start gap-3 p-4">
                  <button type="button" onClick={() => setSel((s) => (picked ? s.filter((x) => x !== m._id) : [...s, m._id]))} aria-label={t("Select")} aria-pressed={picked} className="mt-1 cursor-pointer border-0 bg-transparent p-0 text-forest-deep">
                    {picked ? <FiCheckSquare size={18} className="text-leaf-dark" /> : <FiSquare size={18} />}
                  </button>
                  <button type="button" onClick={() => toggleOpen(m)} aria-expanded={isOpen} className="min-w-0 flex-1 cursor-pointer border-0 bg-transparent p-0 text-start">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      {!m.read && <span className="h-2.5 w-2.5 flex-none rounded-full bg-leaf-dark" aria-label={t("Unread")} />}
                      <span className={cx("font-heading text-[16px] text-forest-deep", m.read ? "font-semibold" : "font-bold")}>{m.name}</span>
                      <Badge tone="gray">{m.lang === "ar" ? "AR" : "EN"}</Badge>
                      <span className="ms-auto text-[12.5px] text-soft">{fmtDateTime(m.createdAt, lang)}</span>
                    </div>
                    {m.subject && <div className="mt-0.5 text-[14px] font-semibold text-body-muted">{m.subject}</div>}
                    {!isOpen && <div className="mt-0.5 line-clamp-1 text-[14px] text-soft">{m.message}</div>}
                  </button>
                  <FiChevronDown className={cx("mt-1 flex-none text-soft transition-transform", isOpen && "rotate-180")} aria-hidden="true" />
                </div>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.25 }} className="overflow-hidden">
                      <div className="border-t border-line/70 px-4 pb-4 pt-3 ps-[46px]">
                        <p className="m-0 whitespace-pre-wrap break-words text-[15px] leading-7 text-[#222]">{m.message}</p>
                        <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-[13.5px]">
                          {m.phone && <a href={`tel:${m.phone}`} className="inline-flex items-center gap-1.5 font-semibold text-forest-deep no-underline hover:underline"><FiPhone size={14} /> <bdi dir="ltr">{m.phone}</bdi></a>}
                          {m.email && <a href={`mailto:${m.email}?subject=Re: ${encodeURIComponent(m.subject || "")}`} className="inline-flex items-center gap-1.5 font-semibold text-forest-deep no-underline hover:underline"><FiMail size={14} /> <bdi dir="ltr">{m.email}</bdi></a>}
                        </div>
                        <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-[12.5px]">
                          <Delivery label={t("Email")} d={m.emailDelivery} />
                          <Delivery label="Telegram" d={m.telegramDelivery} />
                          {(m.emailDelivery?.error || m.telegramDelivery?.error) && m.emailDelivery?.status !== "skipped" && (
                            <span className="text-red-700">{[m.emailDelivery?.status === "failed" && m.emailDelivery.error, m.telegramDelivery?.status === "failed" && m.telegramDelivery.error].filter(Boolean).join(" · ")}</span>
                          )}
                        </div>
                        <div className="mt-4 flex flex-wrap gap-2">
                          <Button size="sm" variant="outline" icon={FiSend} onClick={() => setRead.mutate({ id: m._id, read: !m.read })}>{m.read ? t("Mark as unread") : t("Mark as read")}</Button>
                          <Button size="sm" variant="dangerOutline" icon={FiTrash2} onClick={() => askDelete([m._id])}>{t("Delete")}</Button>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </Card>
            );
          })}
          {data.pages > 1 && (
            <div className="mt-2 flex items-center justify-center gap-3 text-sm">
              <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage(page - 1)}>{t("Previous")}</Button>
              <span className="text-soft">{page} / {data.pages}</span>
              <Button size="sm" variant="outline" disabled={page >= data.pages} onClick={() => setPage(page + 1)}>{t("Next")}</Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
