"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FiArrowLeft, FiExternalLink, FiSave } from "react-icons/fi";
import { api, ApiError } from "@/lib/dash/api";
import { itemKey } from "@/lib/dash/queries";
import { emptyFor, isArticleLive, payloadFor } from "@/lib/dash/utils";
import { FormFields, useFormState } from "./forms";
import { useLang, useT, useToast } from "./Providers";
import { Button, Card, Skeleton } from "./ui";

const POS = ["center", "top", "bottom", "left", "right", "65% center", "35% center"].map((v) => ({ value: v, label: v, raw: true }));
const BLOCKS = [
  { value: "h", label: "Heading" },
  { value: "p", label: "Paragraph" },
  { value: "li", label: "Bullet point" },
  { value: "img", label: "Image" },
  { value: "gal", label: "Image pair / gallery" },
  { value: "tip", label: "Tip box" },
];
const hasText = (b) => ["h", "p", "li", "tip"].includes(b.type);

const blockSpec = {
  type: "group",
  fields: [
    { name: "type", type: "select", label: "Block type", options: BLOCKS, placeholder: false, default: "p" },
    { name: "text", type: "localized", label: "Text", multiline: true, rows: 4, max: 4000, showIf: hasText },
    { name: "image", type: "image", label: "Image", showIf: (b) => b.type === "img" },
    { name: "images", type: "images", label: "Images (1–2)", max: 2, showIf: (b) => b.type === "gal" },
    { name: "caption", type: "localized", label: "Caption", max: 300, showIf: (b) => b.type === "img" || b.type === "gal" },
  ],
};

export const articleFields = [
  { name: "title", type: "localized", label: "Title", required: true, max: 200 },
  { name: "slug", type: "text", label: "URL slug", hint: "Leave empty to generate it from the title. Example: cucumber-planting-seasons", dir: "ltr", max: 120 },
  { name: "tag", type: "localized", label: "Category / tag", max: 60 },
  { name: "cover", type: "image", label: "Cover image", hint: "Shown on cards, at the top of the article and in social previews" },
  { name: "coverPos", type: "select", label: "Cover focus", options: POS, placeholder: false, hint: "Which part of the photo stays visible when it is cropped" },
  { name: "excerpt", type: "localized", label: "Excerpt", multiline: true, rows: 2, max: 500, hint: "Short summary for cards and search results" },
  { name: "intro", type: "localized", label: "Introduction", multiline: true, rows: 4, max: 2000 },
  { name: "blocks", type: "array", label: "Article content", itemLabel: "Block", of: blockSpec, addLabel: "Add content block", max: 80 },
  { name: "readMinutes", type: "number", label: "Reading time (minutes)", min: 1, max: 120, default: 5 },
  { name: "publishedAt", type: "datetime", label: "Publish date" },
  { name: "seo", type: "group", cols: 1, fields: [
    { name: "title", type: "localized", label: "SEO title (optional)", max: 120, hint: "Defaults to the article title" },
    { name: "description", type: "localized", label: "SEO description (optional)", multiline: true, rows: 2, max: 320, hint: "Defaults to the excerpt. 150–160 characters is ideal." },
  ] },
  { name: "published", type: "switch", label: "Published", hint: "Drafts are hidden from the website", default: true },
];

const blank = () => ({ ...emptyFor(articleFields), published: true, readMinutes: 5, coverPos: "center", publishedAt: new Date().toISOString() });

export default function ArticleEditor({ id }) {
  const t = useT();
  const { lang } = useLang();
  const toast = useToast();
  const router = useRouter();
  const qc = useQueryClient();
  const form = useFormState(blank());
  const loadedRef = useRef(null);

  const q = useQuery({ queryKey: itemKey("articles", id), queryFn: () => api(`/articles/${id}`).then((d) => d.item), enabled: !!id });
  const saved = q.data; // what the website has (unsaved edits are not live yet)
  useEffect(() => {
    const it = q.data;
    if (!it) return;
    const sig = `${it._id}:${it.updatedAt}`;
    if (loadedRef.current === sig) return;
    loadedRef.current = sig;
    form.reset({ ...Object.fromEntries(articleFields.map((f) => [f.name, it[f.name] ?? emptyFor([f])[f.name]])), seo: { title: it.seo?.title || { ar: "", en: "" }, description: it.seo?.description || { ar: "", en: "" } } });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q.data]);

  const save = useMutation({
    mutationFn: () => {
      const body = payloadFor(articleFields, form.value);
      if (!body.slug) delete body.slug;
      return id ? api(`/articles/${id}`, { method: "PUT", body }) : api("/articles", { method: "POST", body });
    },
    onSuccess: ({ item }) => {
      qc.invalidateQueries({ queryKey: ["articles"] });
      qc.invalidateQueries({ queryKey: ["overview"] });
      qc.setQueryData(itemKey("articles", item._id), item);
      toast.success(id ? t("Changes saved") : t("Article created"));
      if (!id) router.replace(`/dashboard/articles/${item._id}`);
    },
    onError: (e) => {
      if (e instanceof ApiError && e.errors) form.setErrors(e.errors);
      toast.error(e.message === "Validation failed" ? t("Please fix the highlighted fields") : t(e.message));
    },
  });

  if (id && q.isPending) return <div className="grid gap-4"><Skeleton className="h-12" /><Skeleton className="h-64" /><Skeleton className="h-64" /></div>;
  if (id && q.isError) return <Card className="p-6 text-red-700">{t(q.error.message)}</Card>;

  return (
    <div>
      <div className="sticky top-[65px] z-10 -mx-4 mb-6 flex flex-wrap items-center gap-3 border-b border-line/80 bg-cream/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
        <Link href="/dashboard/articles" className="inline-flex items-center gap-1.5 text-sm font-semibold text-forest-deep no-underline hover:text-leaf-text">
          <FiArrowLeft className="rtl:-scale-x-100" /> {t("Articles")}
        </Link>
        <h1 className="m-0 min-w-0 flex-1 truncate font-heading text-xl font-bold text-forest-deep">{id ? form.value.title?.en || form.value.title?.ar || t("Edit article") : t("New article")}</h1>
        {id && isArticleLive(saved) && saved.slug && (
          <a href={`/${lang}/blog/${saved.slug}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-white px-3.5 py-2 text-[13.5px] font-semibold text-forest-deep no-underline hover:border-leaf">
            <FiExternalLink size={14} /> {t("View")}
          </a>
        )}
        <Button icon={FiSave} loading={save.isPending} onClick={() => save.mutate()}>{t("Save")}</Button>
      </div>
      <Card className="p-5 sm:p-7">
        <FormFields fields={articleFields} form={form} ctx={{}} />
      </Card>
      <div className="mt-5 flex justify-end">
        <Button icon={FiSave} loading={save.isPending} onClick={() => save.mutate()}>{t("Save")}</Button>
      </div>
    </div>
  );
}
