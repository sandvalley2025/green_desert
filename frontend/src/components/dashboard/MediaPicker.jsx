"use client";

import { useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { FiCheck, FiImage, FiSearch, FiTrash2, FiUploadCloud } from "react-icons/fi";
import { api, qs, uploadFiles } from "@/lib/dash/api";
import { useLang, useT, useToast } from "./Providers";
import { Button, Field, Input, Modal, Spinner, cx } from "./ui";

const thumb = (m) => m?.files?.[0]?.url || "";

/** Drag-and-drop uploader with progress. Calls onDone(uploadedItems). */
export function Uploader({ onDone, compact }) {
  const t = useT();
  const toast = useToast();
  const qc = useQueryClient();
  const input = useRef(null);
  const [drag, setDrag] = useState(false);
  const [progress, setProgress] = useState(null);
  const [alt, setAlt] = useState({ ar: "", en: "" });

  async function send(fileList) {
    const files = [...fileList].filter((f) => /^image\/(jpeg|png|webp|avif)$/.test(f.type));
    if (!files.length) return toast.error(t("Only JPG, PNG, WebP or AVIF images are allowed"));
    const fd = new FormData();
    files.forEach((f) => fd.append("files", f));
    if (alt.ar || alt.en) fd.append("alt", JSON.stringify(alt));
    setProgress(0);
    try {
      const { items } = await uploadFiles("/media", fd, setProgress);
      qc.invalidateQueries({ queryKey: ["media"] });
      qc.invalidateQueries({ queryKey: ["overview"] });
      toast.success(t("{n} image(s) uploaded", { n: items.length }));
      setAlt({ ar: "", en: "" });
      onDone?.(items);
    } catch (e) {
      toast.error(e.message);
    } finally {
      setProgress(null);
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          send(e.dataTransfer.files);
        }}
        className={cx(
          "flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed px-4 text-center transition-colors",
          compact ? "py-5" : "py-9",
          drag ? "border-leaf bg-pale" : "border-line bg-white",
        )}
      >
        {progress === null ? (
          <>
            <FiUploadCloud size={26} className="text-leaf-text" aria-hidden="true" />
            <p className="m-0 text-sm text-body-muted">{t("Drag images here, or")}</p>
            <Button variant="leaf" size="sm" onClick={() => input.current?.click()}>
              {t("Choose files")}
            </Button>
            <p className="m-0 text-xs text-soft">{t("JPG, PNG, WebP or AVIF — max 8 MB each. Converted to optimized WebP automatically.")}</p>
          </>
        ) : (
          <div className="w-full max-w-xs">
            <div className="mb-2 flex items-center justify-center gap-2 text-sm font-semibold text-forest-deep">
              <Spinner size={16} /> {progress < 100 ? t("Uploading… {n}%", { n: progress }) : t("Processing images…")}
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-line">
              <div className="h-full rounded-full bg-leaf transition-all" style={{ width: `${progress}%` }} />
            </div>
          </div>
        )}
        <input ref={input} type="file" accept="image/jpeg,image/png,image/webp,image/avif" multiple hidden onChange={(e) => (send(e.target.files), (e.target.value = ""))} />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label={t("Alt text (English)")} hint={t("Describes the image for screen readers and SEO")}>
          <Input value={alt.en} onChange={(e) => setAlt((a) => ({ ...a, en: e.target.value }))} maxLength={300} />
        </Field>
        <Field label={t("Alt text (Arabic)")}>
          <Input dir="rtl" value={alt.ar} onChange={(e) => setAlt((a) => ({ ...a, ar: e.target.value }))} maxLength={300} />
        </Field>
      </div>
    </div>
  );
}

export function MediaGrid({ selected = [], onToggle, page, setPage, q }) {
  const t = useT();
  const { lang } = useLang();
  const { data, isPending, isFetching } = useQuery({
    queryKey: ["media", { page, q }],
    queryFn: () => api(`/media${qs({ page, q, limit: 24 })}`),
    placeholderData: (prev) => prev,
  });
  if (isPending) return <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-6">{Array.from({ length: 12 }, (_, i) => <div key={i} className="aspect-square animate-pulse rounded-xl bg-line/60" />)}</div>;
  if (!data.items.length) return <p className="py-10 text-center text-sm text-soft">{t("No images yet")}</p>;
  return (
    <div className={cx("flex flex-col gap-4 transition-opacity", isFetching && "opacity-70")}>
      <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-6">
        {data.items.map((m) => {
          const on = selected.some((s) => (s._id || s) === m._id);
          return (
            <button
              key={m._id}
              type="button"
              onClick={() => onToggle(m)}
              aria-pressed={on}
              title={m.alt?.[lang] || m.originalName}
              className={cx("group relative aspect-square cursor-pointer overflow-hidden rounded-xl border-2 bg-white transition-all", on ? "border-leaf ring-2 ring-leaf/40" : "border-transparent hover:border-leaf/60")}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={thumb(m)} alt={m.alt?.[lang] || ""} loading="lazy" className="h-full w-full object-cover" />
              {on && (
                <span className="absolute end-1.5 top-1.5 grid h-6 w-6 place-items-center rounded-full bg-leaf text-ink-green shadow">
                  <FiCheck size={14} />
                </span>
              )}
              {!m.alt?.en && !m.alt?.ar && <span className="absolute inset-x-0 bottom-0 bg-amber-500/90 py-0.5 text-center text-[10px] font-bold text-white">{t("No alt text")}</span>}
            </button>
          );
        })}
      </div>
      {data.pages > 1 && (
        <div className="flex items-center justify-center gap-3 text-sm">
          <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage(page - 1)}>
            {t("Previous")}
          </Button>
          <span className="text-soft">
            {page} / {data.pages}
          </span>
          <Button size="sm" variant="outline" disabled={page >= data.pages} onClick={() => setPage(page + 1)}>
            {t("Next")}
          </Button>
        </div>
      )}
    </div>
  );
}

/** Modal to choose existing images or upload new ones. */
export function MediaPicker({ open, onClose, onSelect, multiple = false, selected = [] }) {
  const t = useT();
  const [tab, setTab] = useState("library");
  const [page, setPage] = useState(1);
  const [q, setQ] = useState("");
  const [picked, setPicked] = useState([]);
  const close = () => (setPicked([]), onClose());

  const toggle = (m) => {
    if (!multiple) {
      onSelect(m);
      close();
      return;
    }
    setPicked((p) => (p.some((x) => x._id === m._id) ? p.filter((x) => x._id !== m._id) : [...p, m]));
  };

  return (
    <Modal
      open={open}
      onClose={close}
      title={t("Choose image")}
      size="xl"
      footer={
        multiple ? (
          <>
            <span className="me-auto text-sm text-soft">{t("{n} selected", { n: picked.length })}</span>
            <Button variant="outline" onClick={close}>{t("Cancel")}</Button>
            <Button onClick={() => (onSelect(picked), close())} disabled={!picked.length}>{t("Use selected")}</Button>
          </>
        ) : null
      }
    >
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="inline-flex rounded-xl border border-line bg-white p-1">
          {[
            ["library", t("Library"), FiImage],
            ["upload", t("Upload"), FiUploadCloud],
          ].map(([id, label, Icon]) => (
            <button key={id} type="button" onClick={() => setTab(id)} className={cx("inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-sm font-semibold", tab === id ? "bg-forest text-white" : "text-forest-deep hover:bg-mist")}>
              <Icon size={14} /> {label}
            </button>
          ))}
        </div>
        {tab === "library" && (
          <div className="relative ms-auto w-full max-w-xs">
            <FiSearch className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-soft" size={15} />
            <Input value={q} onChange={(e) => (setQ(e.target.value), setPage(1))} placeholder={t("Search images…")} className="ps-9" />
          </div>
        )}
      </div>
      {tab === "library" ? (
        <MediaGrid selected={multiple ? picked : selected} onToggle={toggle} page={page} setPage={setPage} q={q} />
      ) : (
        <Uploader
          onDone={(items) => {
            if (!multiple) {
              onSelect(items[0]);
              close();
            } else {
              setPicked((p) => [...p, ...items]);
              setTab("library");
            }
          }}
        />
      )}
    </Modal>
  );
}

/** Single image field with preview. value = media object | null */
export function ImageField({ value, onChange, label, error, hint, required, aspect = "aspect-[16/10]", contain }) {
  const t = useT();
  const { lang } = useLang();
  const [open, setOpen] = useState(false);
  return (
    <Field label={label} error={error} hint={hint} required={required}>
      <div className="flex items-stretch gap-3 rounded-2xl border border-line bg-white p-2.5">
        <div className={cx("relative w-36 flex-none overflow-hidden rounded-xl bg-mist", aspect)}>
          {value?.files?.length ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={thumb(value)} alt={value.alt?.[lang] || ""} className={cx("h-full w-full", contain ? "object-contain p-2" : "object-cover")} />
          ) : (
            <div className="grid h-full w-full place-items-center text-soft">
              <FiImage size={26} />
            </div>
          )}
        </div>
        <div className="flex min-w-0 flex-1 flex-col justify-center gap-2">
          {value?.files?.length && <p className="m-0 truncate text-xs text-soft">{value.originalName || t("Selected image")} · {value.width}×{value.height}</p>}
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="outline" icon={FiImage} onClick={() => setOpen(true)}>
              {value ? t("Change") : t("Choose image")}
            </Button>
            {value && (
              <Button size="sm" variant="dangerOutline" icon={FiTrash2} onClick={() => onChange(null)}>
                {t("Remove")}
              </Button>
            )}
          </div>
        </div>
      </div>
      <MediaPicker open={open} onClose={() => setOpen(false)} onSelect={(m) => onChange(m)} selected={value ? [value] : []} />
    </Field>
  );
}

/** Multiple images (article gallery). value = media[] */
export function ImagesField({ value = [], onChange, label, error, max = 6 }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  return (
    <Field label={label} error={error}>
      <div className="flex flex-wrap gap-2.5 rounded-2xl border border-line bg-white p-2.5">
        {value.map((m, i) => (
          <div key={m._id || i} className="group relative h-20 w-28 overflow-hidden rounded-xl bg-mist">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={thumb(m)} alt="" className="h-full w-full object-cover" />
            <button type="button" aria-label={t("Remove")} onClick={() => onChange(value.filter((_, j) => j !== i))} className="absolute end-1 top-1 grid h-6 w-6 cursor-pointer place-items-center rounded-full bg-black/60 text-white opacity-0 transition-opacity group-hover:opacity-100 focus:opacity-100">
              <FiTrash2 size={12} />
            </button>
          </div>
        ))}
        {value.length < max && (
          <button type="button" onClick={() => setOpen(true)} className="grid h-20 w-28 cursor-pointer place-items-center rounded-xl border-2 border-dashed border-line text-soft hover:border-leaf hover:text-leaf-text">
            <FiUploadCloud size={20} />
          </button>
        )}
      </div>
      <MediaPicker open={open} onClose={() => setOpen(false)} multiple selected={value} onSelect={(items) => onChange([...value, ...items.filter((n) => !value.some((v) => v._id === n._id))].slice(0, max))} />
    </Field>
  );
}
