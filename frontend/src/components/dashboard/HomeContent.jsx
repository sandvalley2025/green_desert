"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { FiAward, FiBarChart2, FiFileText, FiHome, FiLayout, FiSearch } from "react-icons/fi";
import { api } from "@/lib/dash/api";
import { SectionForm } from "./SettingsTabs";
import { PageHeader, Tabs } from "./ui";
import { useT } from "./Providers";

const ICONS = ["field", "sack", "barn", "chicken", "cow", "steak", "store"];
const L = (name, label, extra = {}) => ({ name, type: "localized", label, ...extra });

const heroFields = [
  L("title", "Main heading", { multiline: true, rows: 2, max: 200, hint: "Large text over the hero image" }),
  { name: "image", type: "image", label: "Hero background image", hint: "Wide landscape photo, at least 1600px wide" },
];
const introFields = [
  L("heading", "Heading", { multiline: true, rows: 3, max: 400 }),
  L("text", "Paragraph", { multiline: true, rows: 3, max: 1000 }),
  L("statsNote", "Small note under the numbers (optional)", { max: 300 }),
];
const statsFields = [
  {
    name: "stats", type: "array", label: "Numbers", itemLabel: "Number", addLabel: "Add number", max: 8,
    of: {
      type: "group", cols: 2, fields: [
        { name: "value", type: "number", label: "Value", min: 0, default: 0 },
        { name: "suffix", type: "text", label: "Suffix", placeholder: "+", max: 6 },
        { name: "sinceYear", type: "number", label: "Count years since (optional)", hint: "e.g. 2000 — the number then grows every year automatically", min: 1900, max: 2100 },
        L("label", "Label", { max: 120 }),
      ],
    },
  },
];
const missionFields = [
  L("title", "Title", { max: 120 }),
  L("text", "Statement", { multiline: true, rows: 3, max: 600 }),
  { name: "background", type: "image", label: "Background image" },
  {
    name: "groups", type: "array", label: "Groups", itemLabel: "Group", addLabel: "Add group", max: 4,
    of: {
      type: "group", fields: [
        L("title", "Group title", { max: 120 }),
        {
          name: "items", type: "array", label: "Steps", itemLabel: "Step", addLabel: "Add step", max: 5,
          of: { type: "group", fields: [{ name: "icons", type: "icons", label: "Icons", options: ICONS }, L("label", "Label", { max: 120 })] },
        },
      ],
    },
  },
];

const textSections = [
  { section: "crops", title: "Crops section", fields: [L("allButton", "“All varieties” button", { max: 60 }), L("moreButton", "“Learn more” button on a crop card", { max: 60 })] },
  { section: "varieties", title: "Varieties list", fields: [L("allTitle", "Title when showing all varieties", { max: 120 })] },
  { section: "partners", title: "Partners section", fields: [L("title", "Title", { max: 160 }), L("text", "Text", { multiline: true, rows: 2, max: 600 })] },
  { section: "branches", title: "Branches section", fields: [L("title", "Title", { max: 120 }), L("mainLabel", "Headquarters tag", { max: 60 })] },
  { section: "news", title: "News carousel", fields: [L("title", "Title", { max: 160 }), L("allButton", "“All articles” button", { max: 80 })] },
  { section: "blog", title: "Blog page header", fields: [L("title", "Title", { max: 160 }), L("text", "Text", { multiline: true, rows: 2, max: 600 })] },
  { section: "contact", title: "Contact section", fields: [L("title", "Title", { max: 160 }), L("text", "Text", { multiline: true, rows: 2, max: 600 })] },
  { section: "footer", title: "Footer", fields: [L("tagline", "Tagline", { max: 160 }), L("copyright", "Copyright line", { max: 200, hint: "Shown centered at the very bottom, after ©" }), { name: "copyrightUrl", type: "url", label: "Copyright link (optional)", placeholder: "https://", max: 300, hint: "Opens in a new tab. Leave empty to link to the home page." }] },
];

const seoFields = [
  { name: "home", type: "group", fields: [L("title", "Home page — SEO title", { max: 120 }), L("description", "Home page — meta description", { multiline: true, rows: 2, max: 320, hint: "150–160 characters is ideal" })] },
  { name: "blog", type: "group", fields: [L("title", "Blog page — SEO title", { max: 120 }), L("description", "Blog page — meta description", { multiline: true, rows: 2, max: 320 })] },
];

const toMap = (fields, section) => (c) => Object.fromEntries(fields.map((f) => [f.name, c?.[section]?.[f.name] ?? undefined]));

export default function HomeContent() {
  const t = useT();
  const [tab, setTab] = useState("hero");
  const { data: content } = useQuery({ queryKey: ["content"], queryFn: () => api("/content").then((d) => d.content), staleTime: 2 * 60_000 });
  const common = { settings: content, base: "/content", cacheKey: ["content"], respKey: "content" };

  const tabs = [
    { id: "hero", label: t("Hero"), icon: FiHome },
    { id: "intro", label: t("Intro & numbers"), icon: FiBarChart2 },
    { id: "mission", label: t("Mission"), icon: FiAward },
    { id: "texts", label: t("Section texts"), icon: FiLayout },
    { id: "seo", label: t("Page SEO"), icon: FiSearch },
  ];

  return (
    <div>
      <PageHeader title={t("Home page")} subtitle={t("Edit every text and image on the home page, in English and Arabic.")} />
      <Tabs tabs={tabs} value={tab} onChange={setTab} className="mb-6" />
      <div className="grid gap-5">
        {tab === "hero" && <SectionForm {...common} section="hero" fields={heroFields} title="Hero" description="The first screen visitors see." icon={FiHome} map={(c) => ({ title: c.hero?.title, image: c.hero?.image })} />}
        {tab === "intro" && (
          <>
            <SectionForm {...common} section="intro" fields={introFields} title="Introduction" icon={FiFileText} map={(c) => Object.fromEntries(introFields.map((f) => [f.name, c.intro?.[f.name]]))} />
            <SectionForm {...common} section="stats" fields={statsFields} bodyIsArray title="Animated numbers" description="Counters shown next to the introduction." icon={FiBarChart2} map={(c) => ({ stats: c.stats })} />
          </>
        )}
        {tab === "mission" && <SectionForm {...common} section="mission" fields={missionFields} title="Our mission" description="Statement and the two icon flows below it." icon={FiAward} map={(c) => Object.fromEntries(missionFields.map((f) => [f.name, c.mission?.[f.name]]))} />}
        {tab === "texts" &&
          textSections.map((s) => <SectionForm key={s.section} {...common} section={s.section} fields={s.fields} title={s.title} icon={FiLayout} map={toMap(s.fields, s.section)} />)}
        {tab === "seo" && <SectionForm {...common} section="seo" fields={seoFields} title="Search engine & sharing" description="Title and description for the home and blog pages (per language)." icon={FiSearch} map={(c) => ({ home: c.seo?.home, blog: c.seo?.blog })} />}
      </div>
    </div>
  );
}
