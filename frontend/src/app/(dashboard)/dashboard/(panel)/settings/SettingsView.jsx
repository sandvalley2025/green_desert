"use client";

import { useState } from "react";
import { FiGlobe, FiMail, FiSearch, FiSend, FiShare2 } from "react-icons/fi";
import { EmailTab, GeneralTab, SeoTab, TelegramTab, TrackingTab, useSettings } from "@/components/dashboard/SettingsTabs";
import { PageHeader, Tabs } from "@/components/dashboard/ui";
import { useT } from "@/components/dashboard/Providers";

export default function SettingsPage() {
  const t = useT();
  const [tab, setTab] = useState("general");
  const { data: settings } = useSettings();
  const tabs = [
    { id: "general", label: t("General"), icon: FiGlobe },
    { id: "seo", label: t("SEO"), icon: FiSearch },
    { id: "tracking", label: t("Tracking pixels"), icon: FiShare2 },
    { id: "email", label: t("Email"), icon: FiMail },
    { id: "telegram", label: "Telegram", icon: FiSend },
  ];
  return (
    <div>
      <PageHeader title={t("Settings")} subtitle={t("Site information, SEO, tracking, email and Telegram notifications.")} />
      <Tabs tabs={tabs} value={tab} onChange={setTab} className="mb-6" />
      {tab === "general" && <GeneralTab settings={settings} />}
      {tab === "seo" && <SeoTab settings={settings} />}
      {tab === "tracking" && <TrackingTab settings={settings} />}
      {tab === "email" && <EmailTab settings={settings} />}
      {tab === "telegram" && <TelegramTab settings={settings} />}
    </div>
  );
}
