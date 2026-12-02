"use client";

import Link from "next/link";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FiEdit2, FiExternalLink, FiFileText, FiPlus, FiSearch, FiTrash2 } from "react-icons/fi";
import { api } from "@/lib/dash/api";
import { fetchList, listKey } from "@/lib/dash/queries";
import { fmtDateTime, isArticleLive } from "@/lib/dash/utils";
import { pick } from "@/lib/helpers";
import { Badge, Button, Card, EmptyState, Input, PageHeader, Skeleton, Switch, useConfirm } from "@/components/dashboard/ui";
import { RowThumb, useDebounced } from "@/components/dashboard/ResourcePage";
import { useLang, useT, useToast } from "@/components/dashboard/Providers";

export default function ArticlesPage() {
  const t = useT();
  const { lang } = useLang();
  const toast = useToast();
  const confirm = useConfirm();
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const q = useDebounced(search);
  const params = { limit: 200, ...(q ? { q } : {}) };
  const list = useQuery({ queryKey: listKey("articles", params), queryFn: () => fetchList("articles", params), placeholderData: (p) => p });

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["articles"] });
    qc.invalidateQueries({ queryKey: ["overview"] });
  };
  const patch = useMutation({
    mutationFn: ({ item, data }) => api(`/articles/${item._id}`, { method: "PUT", body: data }),
    onMutate: ({ item, data }) => qc.setQueriesData({ queryKey: ["articles", "list"] }, (old) => old && { ...old, items: old.items.map((i) => (i._id === item._id ? { ...i, ...data } : i)) }),
    onError: (e) => toast.error(t(e.message)),
    onSettled: refresh,
  });
  const remove = useMutation({
    mutationFn: (item) => api(`/articles/${item._id}`, { method: "DELETE" }),
    onSuccess: () => (refresh(), toast.success(t("Deleted"))),
    onError: (e) => toast.error(t(e.message)),
  });

  const items = list.data?.items || [];
  return (
    <div>
      <PageHeader
        title={t("Articles")}
        subtitle={t("News and farming tips shown on the blog and the home page carousel.")}
        actions={
          <Link href="/dashboard/articles/new" className="no-underline">
            <Button icon={FiPlus}>{t("New article")}</Button>
          </Link>
        }
      />
      <div className="relative mb-5 w-full max-w-sm">
        <FiSearch className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-soft" size={16} />
        <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t("Search…")} className="ps-10" aria-label={t("Search")} />
      </div>

      {list.isPending ? (
        <div className="grid gap-3">{Array.from({ length: 5 }, (_, i) => <Skeleton key={i} className="h-24" />)}</div>
      ) : items.length === 0 ? (
        <EmptyState icon={FiFileText} title={t("No articles yet")} action={<Link href="/dashboard/articles/new" className="no-underline"><Button icon={FiPlus}>{t("New article")}</Button></Link>} />
      ) : (
        <div className="grid gap-3">
          {items.map((a) => (
            <Card key={a._id} className="flex flex-wrap items-center gap-x-4 gap-y-3 p-3.5 sm:flex-nowrap">
              <RowThumb media={a.cover} />
              <Link href={`/dashboard/articles/${a._id}`} className="min-w-0 flex-1 no-underline">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="truncate font-heading text-[16px] font-bold text-forest-deep">{pick(a.title, lang)}</span>
                  {pick(a.tag, lang) && <Badge tone="green">{pick(a.tag, lang)}</Badge>}
                  {!a.published && <Badge tone="yellow">{t("Draft")}</Badge>}
                  {a.published && !isArticleLive(a) && <Badge tone="gray">{t("Scheduled")}</Badge>}
                </div>
                <div className="mt-0.5 line-clamp-1 text-[13.5px] text-soft">{pick(a.excerpt, lang)}</div>
                <div className="mt-0.5 text-[12.5px] text-soft/80" dir="ltr">/{a.slug} · {fmtDateTime(a.publishedAt, lang)}</div>
              </Link>
              <div className="flex flex-none items-center gap-1.5">
                <div className="me-2"><Switch checked={a.published} onChange={(v) => patch.mutate({ item: a, data: { published: v } })} label={t("Published")} /></div>
                {isArticleLive(a) ? (
                  <a href={`/${lang}/blog/${a.slug}`} target="_blank" rel="noopener noreferrer" aria-label={t("View on website")} title={t("View on website")} className="grid h-9 w-9 place-items-center rounded-xl text-forest-deep hover:bg-mist"><FiExternalLink size={16} /></a>
                ) : (
                  <span aria-hidden="true" className="h-9 w-9" />
                )}
                <Link href={`/dashboard/articles/${a._id}`} aria-label={t("Edit")} className="grid h-9 w-9 place-items-center rounded-xl border border-line text-forest-deep hover:border-leaf"><FiEdit2 size={15} /></Link>
                <Button variant="dangerOutline" size="icon" aria-label={t("Delete")} onClick={async () => (await confirm({ message: t("Delete “{name}”? This cannot be undone.", { name: pick(a.title, lang) }) })) && remove.mutate(a)}>
                  <FiTrash2 size={15} />
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
