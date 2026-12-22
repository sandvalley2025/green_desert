"use client";

import { useState } from "react";
import { FiMail, FiSearch, FiSend, FiShare2 } from "react-icons/fi";
import { EmailTab, SeoTab, TelegramTab, TrackingTab, useSettings } from "@/components/dashboard/SettingsTabs";
import { PageHeader, Tabs } from "@/components/dashboard/ui";
import { useT } from "@/components/dashboard/Providers";

export default function SettingsPage() {
  const t = useT();
  const [tab, setTab] = useState("seo");
  const { data: settings } = useSettings();
  const tabs = [
    { id: "seo", label: t("SEO"), icon: FiSearch },
    { id: "tracking", label: t("Tracking pixels"), icon: FiShare2 },
    { id: "email", label: t("Email"), icon: FiMail },
    { id: "telegram", label: "Telegram", icon: FiSend },
  ];
  return (
    <div>
      <PageHeader title={t("Settings")} subtitle={t("SEO, tracking, email and Telegram notifications.")} />
      <Tabs tabs={tabs} value={tab} onChange={setTab} className="mb-6" />
      {tab === "seo" && <SeoTab settings={settings} />}
      {tab === "tracking" && <TrackingTab settings={settings} />}
      {tab === "email" && <EmailTab settings={settings} />}
      {tab === "telegram" && <TelegramTab settings={settings} />}
    </div>
  );
}
