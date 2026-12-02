"use client";

import { createContext, useCallback, useContext, useEffect, useId, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { FiAlertTriangle, FiX } from "react-icons/fi";
import { useT } from "./Providers";

export const cx = (...a) => a.filter(Boolean).join(" ");

/* ----------------------------------------------------------------- Button */
const VARIANTS = {
  primary: "bg-forest text-white hover:bg-forest-deep focus-visible:outline-leaf",
  leaf: "bg-leaf text-ink-green hover:bg-leaf-dark hover:text-white",
  outline: "border border-line bg-white text-forest-deep hover:border-leaf hover:bg-mist",
  ghost: "text-forest-deep hover:bg-mist",
  danger: "bg-red-600 text-white hover:bg-red-700",
  dangerOutline: "border border-red-200 bg-white text-red-700 hover:bg-red-50",
};
export function Button({ variant = "primary", size = "md", loading, icon: Icon, children, className, disabled, type = "button", ...rest }) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={cx(
        "inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60",
        size === "sm" ? "px-3 py-1.5 text-[13px]" : size === "icon" ? "h-9 w-9 p-0" : "px-4 py-2.5 text-[14px]",
        VARIANTS[variant],
        className,
      )}
      {...rest}
    >
      {loading ? <Spinner size={15} /> : Icon ? <Icon size={size === "sm" ? 14 : 16} aria-hidden="true" /> : null}
      {children}
    </button>
  );
}

export function Spinner({ size = 18, className }) {
  return (
    <svg className={cx("animate-spin", className)} width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity=".25" strokeWidth="3" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export const Skeleton = ({ className }) => <div className={cx("animate-pulse rounded-xl bg-line/60", className)} />;

/* ----------------------------------------------------------------- inputs */
const inputBase =
  "w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-[15px] text-[#111] placeholder:text-soft/60 focus:border-leaf disabled:bg-mist disabled:text-soft";

export function Input({ className, invalid, ...rest }) {
  return <input className={cx(inputBase, invalid && "border-red-400", className)} aria-invalid={invalid || undefined} {...rest} />;
}
export function Textarea({ className, invalid, rows = 3, ...rest }) {
  return <textarea rows={rows} className={cx(inputBase, "resize-y", invalid && "border-red-400", className)} aria-invalid={invalid || undefined} {...rest} />;
}
export function Select({ className, children, invalid, ...rest }) {
  return (
    <select className={cx(inputBase, "cursor-pointer", invalid && "border-red-400", className)} {...rest}>
      {children}
    </select>
  );
}

export function Switch({ checked, onChange, label, disabled }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={!!checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cx("relative inline-flex h-6 w-11 flex-none cursor-pointer items-center rounded-full transition-colors disabled:opacity-50", checked ? "bg-leaf-dark" : "bg-line")}
    >
      <span className={cx("absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all", checked ? "start-[22px]" : "start-0.5")} />
    </button>
  );
}

export function Field({ label, hint, error, required, children, className, htmlFor }) {
  const id = useId();
  return (
    <div className={cx("flex min-w-0 flex-col gap-1.5", className)}>
      {label && (
        <label htmlFor={htmlFor || id} className="text-[13.5px] font-semibold text-forest-deep">
          {label} {required && <span className="text-red-600" aria-hidden="true">*</span>}
        </label>
      )}
      {children}
      {hint && !error && <p className="m-0 text-[12.5px] leading-5 text-soft">{hint}</p>}
      {error && (
        <p role="alert" className="m-0 text-[12.5px] font-medium text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}

/* ------------------------------------------------------------ misc blocks */
export const Card = ({ className, children, ...rest }) => (
  <div className={cx("rounded-2xl border border-line/80 bg-white shadow-[0_1px_2px_rgba(31,58,25,.04)]", className)} {...rest}>
    {children}
  </div>
);

export function Badge({ tone = "gray", children, className }) {
  const tones = {
    gray: "bg-[#EEF0EA] text-[#4a5443]",
    green: "bg-pale text-forest",
    yellow: "bg-amber-100 text-amber-800",
    red: "bg-red-100 text-red-800",
    blue: "bg-sky-100 text-sky-800",
  };
  return <span className={cx("inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[12px] font-semibold", tones[tone], className)}>{children}</span>;
}

export function PageHeader({ title, subtitle, actions }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <h1 className="m-0 font-heading text-[26px] font-bold leading-tight text-forest-deep">{title}</h1>
        {subtitle && <p className="m-0 mt-1 text-[14px] text-soft">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function EmptyState({ icon: Icon, title, text, action }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-line bg-white/60 px-6 py-14 text-center">
      {Icon && <Icon size={34} className="text-leaf" aria-hidden="true" />}
      <div className="font-heading text-lg font-bold text-forest-deep">{title}</div>
      {text && <p className="m-0 max-w-sm text-sm text-soft">{text}</p>}
      {action}
    </div>
  );
}

export function Tabs({ tabs, value, onChange, className }) {
  return (
    <div role="tablist" className={cx("no-scrollbar flex gap-1 overflow-x-auto rounded-2xl border border-line/80 bg-white p-1", className)}>
      {tabs.map((tab) => {
        const on = tab.id === value;
        return (
          <button
            key={tab.id}
            role="tab"
            type="button"
            aria-selected={on}
            onClick={() => onChange(tab.id)}
            className={cx(
              "relative inline-flex flex-none cursor-pointer items-center gap-2 whitespace-nowrap rounded-xl px-4 py-2 text-[14px] font-semibold transition-colors",
              on ? "text-white" : "text-forest-deep hover:bg-mist",
            )}
          >
            {on && <motion.span layoutId={`tab-${tabs[0].id}`} className="absolute inset-0 rounded-xl bg-forest" transition={{ type: "spring", duration: 0.4, bounce: 0.15 }} />}
            <span className="relative z-10 inline-flex items-center gap-2">
              {tab.icon && <tab.icon size={15} aria-hidden="true" />}
              {tab.label}
              {tab.badge ? <span className="rounded-full bg-leaf px-1.5 text-[11px] font-bold text-ink-green">{tab.badge}</span> : null}
            </span>
          </button>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------------ Modal */
export function Modal({ open, onClose, title, children, footer, size = "md" }) {
  const t = useT();
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && onClose?.();
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    ref.current?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);
  const widths = { sm: "max-w-md", md: "max-w-2xl", lg: "max-w-4xl", xl: "max-w-6xl" };
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[80] flex items-end justify-center sm:items-center sm:p-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <div className="absolute inset-0 bg-ink-green/50 backdrop-blur-[2px]" onClick={onClose} aria-hidden="true" />
          <motion.div
            ref={ref}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-label={title}
            initial={{ y: 30, opacity: 0, scale: 0.98 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 20, opacity: 0 }}
            transition={{ duration: 0.25, ease: [0.2, 0.7, 0.2, 1] }}
            className={cx("relative flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-3xl bg-cream shadow-2xl outline-none sm:rounded-3xl", widths[size])}
          >
            <div className="flex items-center justify-between gap-3 border-b border-line bg-white px-5 py-4">
              <h2 className="m-0 font-heading text-lg font-bold text-forest-deep">{title}</h2>
              <button type="button" onClick={onClose} aria-label={t("Close")} className="grid h-9 w-9 cursor-pointer place-items-center rounded-full text-forest-deep hover:bg-mist">
                <FiX size={19} />
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5">{children}</div>
            {footer && <div className="flex flex-wrap items-center justify-end gap-2 border-t border-line bg-white px-5 py-3.5">{footer}</div>}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* -------------------------------------------------------- confirm dialog */
const ConfirmCtx = createContext(() => Promise.resolve(false));
export const useConfirm = () => useContext(ConfirmCtx);

export function ConfirmProvider({ children }) {
  const t = useT();
  const [state, setState] = useState(null);
  const confirm = useCallback((opts) => new Promise((resolve) => setState({ ...opts, resolve })), []);
  const close = (v) => {
    state?.resolve(v);
    setState(null);
  };
  return (
    <ConfirmCtx.Provider value={confirm}>
      {children}
      <Modal
        open={!!state}
        onClose={() => close(false)}
        title={state?.title || t("Are you sure?")}
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => close(false)}>
              {t("Cancel")}
            </Button>
            <Button variant={state?.danger === false ? "primary" : "danger"} onClick={() => close(true)}>
              {state?.confirmLabel || t("Delete")}
            </Button>
          </>
        }
      >
        <div className="flex gap-3">
          <FiAlertTriangle className="mt-0.5 flex-none text-amber-600" size={22} aria-hidden="true" />
          <p className="m-0 text-[15px] leading-7 text-body-muted">{state?.message}</p>
        </div>
      </Modal>
    </ConfirmCtx.Provider>
  );
}
