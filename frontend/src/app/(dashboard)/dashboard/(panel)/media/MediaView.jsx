"use client";

import { useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FiAlertTriangle, FiImage, FiRefreshCw, FiSave, FiSearch, FiTrash2, FiUploadCloud } from "react-icons/fi";
import { api, ApiError, qs, uploadFiles } from "@/lib/dash/api";
import { fmtBytes } from "@/lib/dash/utils";
import { Badge, Button, Card, EmptyState, Input, Modal, PageHeader, Skeleton, cx, useConfirm } from "@/components/dashboard/ui";
import { Uploader } from "@/components/dashboard/MediaPicker";
import { Localized } from "@/components/dashboard/forms";
import { useDebounced } from "@/components/dashboard/ResourcePage";
import { useLang, useT, useToast } from "@/components/dashboard/Providers";

const MODEL_LABEL = { Crop: "Crops", Variety: "Varieties", Partner: "Partners", Article: "Articles", Content: "Home page", Settings: "Settings" };

function Detail({ media, onClose }) {
  const t = useT();
  const toast = useToast();
  const confirm = useConfirm();
  const qc = useQueryClient();
  const fileInput = useRef(null);
  const [alt, setAlt] = useState(media.alt || { ar: "", en: "" });
  const [progress, setProgress] = useState(null);

  const usage = useQuery({ queryKey: ["media", "usage", media._id], queryFn: () => api(`/media/${media._id}/usage`) });
  const inUse = (usage.data?.usage || []).reduce((n, u) => n + u.count, 0);

  const saveAlt = useMutation({
    mutationFn: () => api(`/media/${media._id}`, { method: "PATCH", body: { alt } }),
    onSuccess: () => (qc.invalidateQueries({ queryKey: ["media"] }), toast.success(t("Alt text saved"))),
    onError: (e) => toast.error(t(e.message)),
  });
  const del = useMutation({
    mutationFn: () => api(`/media/${media._id}`, { method: "DELETE" }),
    onSuccess: () => (qc.invalidateQueries({ queryKey: ["media"] }), qc.invalidateQueries({ queryKey: ["overview"] }), toast.success(t("Image deleted")), onClose()),
    onError: (e) => toast.error(e instanceof ApiError && e.status === 409 ? t("This image is in use. Replace it where it is used first.") : t(e.message)),
  });

  async function replace(file) {
    if (!file) return;
    const fd = new FormData();
    fd.append("file", file);
    setProgress(0);
    try {
      await uploadFiles(`/media/${media._id}/file`, fd, setProgress, "PUT");
      // the new file has new URLs: refresh every cached list that shows this image (crops, varieties, content…)
      qc.invalidateQueries();
      toast.success(t("Image replaced everywhere it is used"));
      onClose();
    } catch (e) {
      toast.error(t(e.message));
    } finally {
      setProgress(null);
    }
  }

  const largest = media.files[media.files.length - 1];
  return (
    <Modal
      open
      onClose={onClose}
      size="lg"
      title={media.originalName || t("Image details")}
      footer={
        <>
          <Button variant="dangerOutline" icon={FiTrash2} disabled={inUse > 0} title={inUse ? t("In use — cannot delete") : undefined} onClick={async () => (await confirm({ message: t("Delete this image permanently?") })) && del.mutate()}>
            {t("Delete")}
          </Button>
          <Button variant="outline" icon={FiRefreshCw} loading={progress !== null} onClick={() => fileInput.current?.click()}>
            {progress !== null ? `${progress}%` : t("Replace file")}
          </Button>
          <input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp,image/avif" hidden onChange={(e) => (replace(e.target.files[0]), (e.target.value = ""))} />
          <Button icon={FiSave} loading={saveAlt.isPending} onClick={() => saveAlt.mutate()}>{t("Save alt text")}</Button>
        </>
      }
    >
      <div className="grid gap-6 md:grid-cols-[1.1fr_1fr]">
        <div className="overflow-hidden rounded-2xl bg-[repeating-conic-gradient(#e9ece3_0%_25%,#f6f8f1_0%_50%)] bg-[length:20px_20px]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={largest.url} alt={alt.en || alt.ar || ""} className="max-h-[420px] w-full object-contain" />
        </div>
        <div className="flex flex-col gap-4">
          <Localized label={t("Alt text")} value={alt} onChange={setAlt} max={300} hint={t("Describe the image. Used for accessibility and SEO.")} />
          <dl className="m-0 grid grid-cols-2 gap-x-4 gap-y-2 text-[13.5px]">
            <dt className="text-soft">{t("Original size")}</dt>
            <dd className="m-0 font-semibold" dir="ltr">{media.width}×{media.height}</dd>
            <dt className="text-soft">{t("Uploaded file")}</dt>
            <dd className="m-0 font-semibold">{fmtBytes(media.bytes)}</dd>
            <dt className="text-soft">{t("Optimized variants")}</dt>
            <dd className="m-0 font-semibold" dir="ltr">{media.files.map((f) => `${f.w}w`).join(" · ")}</dd>
          </dl>
          <div>
            <div className="mb-1.5 text-[13.5px] font-semibold text-forest-deep">{t("Used in")}</div>
            {usage.isPending ? (
              <Skeleton className="h-6 w-40" />
            ) : inUse ? (
              <div className="flex flex-wrap gap-1.5">
                {usage.data.usage.map((u) => (
                  <Badge key={u.model} tone="green">{t(MODEL_LABEL[u.model] || u.model)} ({u.count})</Badge>
                ))}
              </div>
            ) : (
              <span className="text-sm text-soft">{t("Not used anywhere yet")}</span>
            )}
            {inUse > 0 && (
              <p className="m-0 mt-2 flex items-start gap-1.5 text-[12.5px] text-amber-800">
                <FiAlertTriangle className="mt-0.5 flex-none" /> {t("Images in use can't be deleted. Use “Replace file” to swap the picture everywhere at once.")}
              </p>
            )}
          </div>
        </div>
      </div>
    </Modal>
  );
}

export default function MediaPage() {
  const t = useT();
  const { lang } = useLang();
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [showUpload, setShowUpload] = useState(false);
  const [selected, setSelected] = useState(null);
  const search = useDebounced(q);

  const { data, isPending, isFetching } = useQuery({
    queryKey: ["media", { page, q: search }],
    queryFn: () => api(`/media${qs({ page, q: search, limit: 36 })}`),
    placeholderData: (p) => p,
  });

  return (
    <div>
      <PageHeader
        title={t("Media library")}
        subtitle={t("Every image is checked, optimized to WebP in several sizes and stored on your server.")}
        actions={<Button icon={FiUploadCloud} onClick={() => setShowUpload((s) => !s)}>{t("Upload images")}</Button>}
      />
      {showUpload && (
        <Card className="mb-6 p-5">
          <Uploader onDone={() => setShowUpload(false)} compact />
        </Card>
      )}
      <div className="relative mb-5 w-full max-w-sm">
        <FiSearch className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-soft" size={16} />
        <Input value={q} onChange={(e) => (setQ(e.target.value), setPage(1))} placeholder={t("Search images…")} className="ps-10" aria-label={t("Search")} />
      </div>

      {isPending ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-6">{Array.from({ length: 12 }, (_, i) => <Skeleton key={i} className="aspect-square" />)}</div>
      ) : data.items.length === 0 ? (
        <EmptyState icon={FiImage} title={t("No images yet")} text={t("Upload your first image to get started.")} />
      ) : (
        <div className={cx("transition-opacity", isFetching && "opacity-70")}>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-6">
            {data.items.map((m) => (
              <button key={m._id} type="button" onClick={() => setSelected(m)} className="group cursor-pointer overflow-hidden rounded-2xl border border-line/80 bg-white p-0 text-start transition-shadow hover:shadow-lg">
                <div className="relative aspect-square overflow-hidden bg-mist">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={m.files[0].url} alt={m.alt?.[lang] || ""} loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                  {!m.alt?.en && !m.alt?.ar && <span className="absolute inset-x-0 bottom-0 bg-amber-500/90 py-0.5 text-center text-[10.5px] font-bold text-white">{t("No alt text")}</span>}
                </div>
                <div className="px-3 py-2">
                  <div className="truncate text-[13px] font-semibold text-forest-deep">{m.originalName}</div>
                  <div className="text-[12px] text-soft" dir="ltr">{m.width}×{m.height} · {fmtBytes(m.bytes)}</div>
                </div>
              </button>
            ))}
          </div>
          {data.pages > 1 && (
            <div className="mt-6 flex items-center justify-center gap-3 text-sm">
              <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage(page - 1)}>{t("Previous")}</Button>
              <span className="text-soft">{page} / {data.pages}</span>
              <Button size="sm" variant="outline" disabled={page >= data.pages} onClick={() => setPage(page + 1)}>{t("Next")}</Button>
            </div>
          )}
        </div>
      )}
      {selected && <Detail key={selected._id} media={selected} onClose={() => setSelected(null)} />}
    </div>
  );
}
