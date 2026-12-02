"use client";

import { useState } from "react";
import { FiArrowDown, FiArrowUp, FiPlus, FiTrash2, FiEye, FiEyeOff } from "react-icons/fi";
import { ImageField, ImagesField } from "./MediaPicker";
import { useT } from "./Providers";
import { Button, Field, Input, Select, Switch, Textarea, cx } from "./ui";
import { emptyValue, errFor, getIn, setIn } from "@/lib/dash/utils";

/** state holder for a form described by field specs */
export function useFormState(initial) {
  const [value, setValue] = useState(initial);
  const [errors, setErrors] = useState({});
  const set = (path, v) => setValue((s) => setIn(s, path, v));
  return { value, setValue, errors, setErrors, set, reset: (v) => (setValue(v), setErrors({})) };
}

export function Localized({ label, value, onChange, multiline, rows = 3, required, error, hint, max, placeholder, invalid }) {
  const v = value || { ar: "", en: "" };
  const Comp = multiline ? Textarea : Input;
  return (
    <Field label={label} required={required} error={error} hint={hint}>
      <div className="grid gap-2 md:grid-cols-2">
        <div className="relative">
          <span className="pointer-events-none absolute right-3 top-2.5 z-10 rounded bg-mist px-1.5 text-[10px] font-bold text-leaf-text">EN</span>
          <Comp dir="ltr" lang="en" value={v.en || ""} onChange={(e) => onChange({ ...v, en: e.target.value })} maxLength={max} placeholder={placeholder} invalid={invalid || !!error} {...(multiline ? { rows } : {})} className="!pr-11" />
        </div>
        <div className="relative">
          <span className="pointer-events-none absolute left-3 top-2.5 z-10 rounded bg-mist px-1.5 text-[10px] font-bold text-leaf-text">AR</span>
          <Comp dir="rtl" lang="ar" value={v.ar || ""} onChange={(e) => onChange({ ...v, ar: e.target.value })} maxLength={max} invalid={invalid || !!error} {...(multiline ? { rows } : {})} className="!pl-11" />
        </div>
      </div>
    </Field>
  );
}

function Strings({ label, value = [], onChange, placeholder, type = "text", error, dir, addLabel }) {
  const t = useT();
  return (
    <Field label={label} error={error}>
      <div className="flex flex-col gap-2">
        {value.map((v, i) => (
          <div key={i} className="flex gap-2">
            <Input type={type} dir={dir} value={v} placeholder={placeholder} onChange={(e) => onChange(value.map((x, j) => (j === i ? e.target.value : x)))} />
            <Button variant="dangerOutline" size="icon" aria-label={t("Remove")} onClick={() => onChange(value.filter((_, j) => j !== i))}>
              <FiTrash2 size={15} />
            </Button>
          </div>
        ))}
        <Button variant="outline" size="sm" icon={FiPlus} className="self-start" onClick={() => onChange([...value, ""])}>
          {addLabel || t("Add")}
        </Button>
      </div>
    </Field>
  );
}

function Icons({ label, value = [], onChange, options, error }) {
  const t = useT();
  return (
    <Field label={label} error={error}>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => {
          const on = value.includes(o);
          return (
            <button
              key={o}
              type="button"
              aria-pressed={on}
              title={o}
              onClick={() => onChange(on ? value.filter((x) => x !== o) : [...value, o])}
              className={cx("grid h-14 w-14 cursor-pointer place-items-center rounded-xl border-2 bg-forest p-1.5 transition-all", on ? "border-leaf ring-2 ring-leaf/40" : "border-transparent opacity-60 hover:opacity-100")}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/icons/${o}.png`} alt={o} className="max-h-full max-w-full" />
            </button>
          );
        })}
      </div>
      <p className="m-0 text-xs text-soft">{t("Up to 3 icons per item")}</p>
    </Field>
  );
}

function ArrayField({ spec, label, value = [], onChange, errors, path, ctx }) {
  const t = useT();
  const move = (i, d) => {
    const next = [...value];
    const j = i + d;
    if (j < 0 || j >= next.length) return;
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };
  return (
    <div className="flex flex-col gap-3">
      {label && <div className="text-[13.5px] font-semibold text-forest-deep">{label}</div>}
      {value.map((item, i) => (
        <div key={i} className="rounded-2xl border border-line bg-white p-3.5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <span className="text-[12.5px] font-bold uppercase tracking-wide text-leaf-text">
              {spec.itemLabel ? t(spec.itemLabel) : t("Item")} {i + 1}
            </span>
            <div className="flex gap-1">
              <Button variant="ghost" size="icon" aria-label={t("Move up")} disabled={i === 0} onClick={() => move(i, -1)}><FiArrowUp size={15} /></Button>
              <Button variant="ghost" size="icon" aria-label={t("Move down")} disabled={i === value.length - 1} onClick={() => move(i, 1)}><FiArrowDown size={15} /></Button>
              <Button variant="dangerOutline" size="icon" aria-label={t("Remove")} onClick={() => onChange(value.filter((_, j) => j !== i))}><FiTrash2 size={15} /></Button>
            </div>
          </div>
          <FieldRenderer spec={{ ...spec.of, label: spec.of.label }} value={item} onChange={(v) => onChange(value.map((x, j) => (j === i ? v : x)))} errors={errors} path={`${path}.${i}`} ctx={ctx} hideLabel />
        </div>
      ))}
      {(!spec.max || value.length < spec.max) && (
        <Button variant="outline" size="sm" icon={FiPlus} className="self-start" onClick={() => onChange([...value, emptyValue(spec.of)])}>
          {spec.addLabel ? t(spec.addLabel) : t("Add")}
        </Button>
      )}
    </div>
  );
}

export function FieldRenderer({ spec, value, onChange, errors, path, ctx = {}, hideLabel }) {
  const t = useT();
  const label = hideLabel || !spec.label ? undefined : t(spec.label);
  const hint = spec.hint ? t(spec.hint) : undefined;
  const error = errFor(errors, path);
  if (spec.showIf && !spec.showIf(ctx.root || {})) return null;

  switch (spec.type) {
    case "localized":
      return <Localized label={label} value={value} onChange={onChange} multiline={spec.multiline} rows={spec.rows} required={spec.required} error={error} hint={hint} max={spec.max} placeholder={spec.placeholder} />;
    case "text":
    case "email":
    case "url":
    case "password":
      return <TextField spec={spec} label={label} hint={hint} error={error} value={value} onChange={onChange} />;
    case "textarea":
      return (
        <Field label={label} required={spec.required} error={error} hint={hint}>
          <Textarea value={value ?? ""} rows={spec.rows || 4} onChange={(e) => onChange(e.target.value)} maxLength={spec.max} invalid={!!error} dir={spec.dir} placeholder={spec.placeholder} className={spec.mono ? "font-mono text-[13px]" : ""} />
        </Field>
      );
    case "number":
      return (
        <Field label={label} required={spec.required} error={error} hint={hint}>
          <Input type="number" min={spec.min} max={spec.max} step={spec.step} value={value ?? ""} onChange={(e) => onChange(e.target.value === "" ? "" : Number(e.target.value))} invalid={!!error} />
        </Field>
      );
    case "switch":
      return (
        <div className="flex items-center justify-between gap-4 rounded-xl border border-line bg-white px-4 py-3">
          <div className="min-w-0">
            <div className="text-[14px] font-semibold text-forest-deep">{t(spec.label)}</div>
            {hint && <div className="text-[12.5px] text-soft">{hint}</div>}
          </div>
          <Switch checked={!!value} onChange={onChange} label={t(spec.label)} />
        </div>
      );
    case "select": {
      const opts = spec.options || ctx.options?.[spec.optionsKey] || [];
      const cur = value && typeof value === "object" ? value._id : value;
      return (
        <Field label={label} required={spec.required} error={error} hint={hint}>
          <Select value={cur ?? ""} onChange={(e) => onChange(e.target.value)} invalid={!!error}>
            {spec.placeholder !== false && <option value="">{t(spec.placeholder || "Select…")}</option>}
            {opts.map((o) => (
              <option key={o.value} value={o.value}>
                {o.raw ? o.label : t(o.label)}
              </option>
            ))}
          </Select>
        </Field>
      );
    }
    case "image":
      return <ImageField value={value} onChange={onChange} label={label} error={error} hint={hint} required={spec.required} aspect={spec.aspect} contain={spec.contain} />;
    case "images":
      return <ImagesField value={value} onChange={onChange} label={label} error={error} max={spec.max} />;
    case "strings":
      return <Strings label={label} value={value} onChange={onChange} error={error} type={spec.inputType} dir={spec.dir} placeholder={spec.placeholder} addLabel={spec.addLabel ? t(spec.addLabel) : undefined} />;
    case "icons":
      return <Icons label={label} value={value} onChange={(v) => onChange(v.slice(0, 3))} options={spec.options} error={error} />;
    case "array":
      return <ArrayField spec={spec} label={label} value={value} onChange={onChange} errors={errors} path={path} ctx={ctx} />;
    case "group":
      return (
        <div className={cx("grid gap-4", spec.cols === 2 && "md:grid-cols-2")}>
          {spec.fields.map((f) => (
            <FieldRenderer key={f.name} spec={f} value={value?.[f.name]} onChange={(v) => onChange({ ...(value || {}), [f.name]: v })} errors={errors} path={`${path}.${f.name}`} ctx={{ ...ctx, root: value || {} }} />
          ))}
        </div>
      );
    case "datetime": {
      const local = value ? new Date(new Date(value).getTime() - new Date(value).getTimezoneOffset() * 60000).toISOString().slice(0, 16) : "";
      return (
        <Field label={label} error={error} hint={hint}>
          <Input type="datetime-local" dir="ltr" value={local} onChange={(e) => onChange(e.target.value ? new Date(e.target.value).toISOString() : "")} invalid={!!error} />
        </Field>
      );
    }
    case "readonly":
      return (
        <Field label={label}>
          <div className="rounded-xl bg-mist px-3.5 py-2.5 text-sm text-body-muted">{value}</div>
        </Field>
      );
    default:
      return null;
  }
}

function TextField({ spec, label, hint, error, value, onChange }) {
  const t = useT();
  const [show, setShow] = useState(false);
  const isPw = spec.type === "password";
  return (
    <Field label={label} required={spec.required} error={error} hint={hint}>
      <div className="relative">
        <Input
          type={isPw && !show ? "password" : spec.type === "password" ? "text" : spec.type}
          dir={spec.dir || (spec.type === "email" || spec.type === "url" || isPw ? "ltr" : undefined)}
          value={value ?? ""}
          onChange={(e) => onChange(e.target.value)}
          maxLength={spec.max}
          placeholder={spec.placeholder}
          autoComplete={spec.autoComplete || (isPw ? "new-password" : "off")}
          invalid={!!error}
          className={isPw ? "pe-11" : ""}
        />
        {isPw && (
          <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? t("Hide") : t("Show")} className="absolute end-2 top-1/2 grid h-8 w-8 -translate-y-1/2 cursor-pointer place-items-center rounded-lg text-soft hover:bg-mist">
            {show ? <FiEyeOff size={16} /> : <FiEye size={16} />}
          </button>
        )}
      </div>
    </Field>
  );
}

/** renders a list of field specs against form state */
export function FormFields({ fields, form, ctx }) {
  return (
    <div className="flex flex-col gap-5">
      {fields.map((f) => (
        <FieldRenderer key={f.name} spec={f} value={getIn(form.value, f.name)} onChange={(v) => form.set(f.name, v)} errors={form.errors} path={f.name} ctx={{ ...ctx, root: form.value }} />
      ))}
    </div>
  );
}
