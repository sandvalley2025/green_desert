"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { FiKey, FiLogOut, FiSave, FiShield, FiUser } from "react-icons/fi";
import { api, ApiError } from "@/lib/dash/api";
import { FieldRenderer } from "@/components/dashboard/forms";
import { PasswordStrength } from "@/components/dashboard/AuthPages";
import { useAuth, useT, useToast } from "@/components/dashboard/Providers";
import { Button, Card, PageHeader, useConfirm } from "@/components/dashboard/ui";

function CardHead({ icon: Icon, title, text }) {
  return (
    <div className="mb-5 flex items-start gap-3">
      <span className="grid h-10 w-10 flex-none place-items-center rounded-xl bg-pale text-forest"><Icon size={19} /></span>
      <div>
        <h2 className="m-0 font-heading text-lg font-bold text-forest-deep">{title}</h2>
        {text && <p className="m-0 mt-0.5 text-[13.5px] text-soft">{text}</p>}
      </div>
    </div>
  );
}

function Profile() {
  const t = useT();
  const toast = useToast();
  const qc = useQueryClient();
  const { admin } = useAuth();
  const [v, setV] = useState({ name: admin?.name || "", email: admin?.email || "", currentPassword: "" });
  const [errors, setErrors] = useState({});
  const emailChanged = v.email.trim().toLowerCase() !== admin?.email;
  const save = useMutation({
    mutationFn: () => api("/auth/profile", { method: "PATCH", body: { name: v.name.trim(), email: v.email.trim(), ...(emailChanged ? { currentPassword: v.currentPassword } : {}) } }),
    onSuccess: ({ admin: a }) => (qc.setQueryData(["me"], a), setErrors({}), setV((s) => ({ ...s, currentPassword: "" })), toast.success(t("Profile updated"))),
    onError: (e) => (setErrors(e instanceof ApiError ? e.errors || {} : {}), toast.error(t(e.message))),
  });
  return (
    <Card className="p-5 sm:p-7">
      <CardHead icon={FiUser} title={t("Profile")} text={t("Your name and sign-in email.")} />
      <div className="grid gap-4 sm:grid-cols-2">
        <FieldRenderer spec={{ type: "text", name: "name", label: "Name", max: 80 }} value={v.name} onChange={(x) => setV({ ...v, name: x })} errors={errors} path="name" />
        <FieldRenderer spec={{ type: "email", name: "email", label: "Email", max: 160 }} value={v.email} onChange={(x) => setV({ ...v, email: x })} errors={errors} path="email" />
        {emailChanged && (
          <div className="sm:col-span-2">
            <FieldRenderer spec={{ type: "password", name: "cp", label: "Current password", hint: "Required to change your email", autoComplete: "current-password" }} value={v.currentPassword} onChange={(x) => setV({ ...v, currentPassword: x })} errors={errors} path="currentPassword" />
          </div>
        )}
      </div>
      <div className="mt-5 flex justify-end">
        <Button icon={FiSave} loading={save.isPending} onClick={() => save.mutate()}>{t("Save profile")}</Button>
      </div>
    </Card>
  );
}

function Password() {
  const t = useT();
  const toast = useToast();
  const [v, setV] = useState({ cur: "", next: "", confirm: "" });
  const [errors, setErrors] = useState({});
  const change = useMutation({
    mutationFn: () => api("/auth/change-password", { method: "POST", body: { currentPassword: v.cur, newPassword: v.next } }),
    onSuccess: () => (setV({ cur: "", next: "", confirm: "" }), setErrors({}), toast.success(t("Password changed. Other devices were signed out."))),
    onError: (e) => (setErrors(e instanceof ApiError ? { cur: e.errors?.currentPassword, next: e.errors?.newPassword || e.errors?.["newPassword"] } : {}), toast.error(t(e.message))),
  });
  function submit() {
    const er = {};
    if (!v.cur) er.cur = t("Enter your current password");
    if (v.next.length < 8 || !/[A-Za-z]/.test(v.next) || !/\d/.test(v.next)) er.next = t("Use at least 8 characters with a letter and a number");
    if (v.next !== v.confirm) er.confirm = t("Passwords do not match");
    setErrors(er);
    if (!Object.keys(er).length) change.mutate();
  }
  return (
    <Card className="p-5 sm:p-7">
      <CardHead icon={FiKey} title={t("Change password")} text={t("Pick a strong password you don't use anywhere else.")} />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <FieldRenderer spec={{ type: "password", name: "cur", label: "Current password", autoComplete: "current-password" }} value={v.cur} onChange={(x) => setV({ ...v, cur: x })} errors={errors} path="cur" />
        </div>
        <FieldRenderer spec={{ type: "password", name: "next", label: "New password" }} value={v.next} onChange={(x) => setV({ ...v, next: x })} errors={errors} path="next" />
        <FieldRenderer spec={{ type: "password", name: "confirm", label: "Confirm new password" }} value={v.confirm} onChange={(x) => setV({ ...v, confirm: x })} errors={errors} path="confirm" />
        <div className="sm:col-span-2"><PasswordStrength value={v.next} /></div>
      </div>
      <div className="mt-5 flex justify-end">
        <Button icon={FiKey} loading={change.isPending} onClick={submit}>{t("Update password")}</Button>
      </div>
    </Card>
  );
}

function Sessions() {
  const t = useT();
  const toast = useToast();
  const confirm = useConfirm();
  const { logout } = useAuth();
  const all = useMutation({
    mutationFn: () => api("/auth/logout-all", { method: "POST" }),
    onSuccess: () => logout(),
    onError: (e) => toast.error(t(e.message)),
  });
  return (
    <Card className="p-5 sm:p-7">
      <CardHead icon={FiShield} title={t("Sessions")} text={t("You stay signed in on this browser for 30 days when “Keep me signed in” is on.")} />
      <div className="flex flex-wrap gap-3">
        <Button variant="outline" icon={FiLogOut} onClick={logout}>{t("Sign out")}</Button>
        <Button variant="dangerOutline" icon={FiShield} loading={all.isPending} onClick={async () => (await confirm({ title: t("Sign out everywhere?"), confirmLabel: t("Sign out everywhere"), message: t("Every device, including this one, will be signed out.") })) && all.mutate()}>
          {t("Sign out on all devices")}
        </Button>
      </div>
    </Card>
  );
}

export default function AccountPage() {
  const t = useT();
  const { admin } = useAuth();
  return (
    <div>
      <PageHeader title={t("Account")} subtitle={t("Manage your admin login.")} />
      <div className="grid max-w-3xl gap-5">
        <Profile key={admin?.email} />
        <Password />
        <Sessions />
      </div>
    </div>
  );
}
