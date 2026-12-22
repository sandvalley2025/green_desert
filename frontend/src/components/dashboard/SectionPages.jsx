"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { FiAward, FiBarChart2, FiFileText, FiGlobe, FiHome, FiLayout, FiSearch } from "react-icons/fi";
import { api } from "@/lib/dash/api";
import { SectionForm, footerContactFields, identityFields, useSettings } from "./SettingsTabs";
import { Card, PageHeader } from "./ui";
import { useT } from "./Providers";

/* One dashboard page per website section. Card sections (crops, varieties, partners, branches) keep
 * their own list pages and show their headings there through <SectionTexts>. */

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

const TEXTS = {
  crops: { title: "Section texts", fields: [L("allButton", "“All varieties” button", { max: 60 }), L("moreButton", "“Learn more” button on a crop card", { max: 60 })] },
  varieties: { title: "Section texts", fields: [L("allTitle", "Title when showing all varieties", { max: 120 })] },
  partners: { title: "Section texts", fields: [L("title", "Title", { max: 160 }), L("text", "Text", { multiline: true, rows: 2, max: 600 })] },
  branches: { title: "Section texts", fields: [L("title", "Title", { max: 120 }), L("mainLabel", "Headquarters tag", { max: 60 })] },
  news: { title: "News carousel", fields: [L("title", "Title", { max: 160 }), L("allButton", "“All articles” button", { max: 80 })] },
  blog: { title: "Blog page header", fields: [L("title", "Title", { max: 160 }), L("text", "Text", { multiline: true, rows: 2, max: 600 })] },
  contact: { title: "Contact section", fields: [L("title", "Title", { max: 160 }), L("text", "Text", { multiline: true, rows: 2, max: 600 })] },
  footer: { title: "Footer", fields: [L("tagline", "Tagline", { max: 160 }), L("copyright", "Copyright line", { max: 200, hint: "Shown centered at the very bottom, after ©" })] },
};

const seoGroup = (name, title, description) => [{ name, type: "group", fields: [L("title", title, { max: 120 }), L("description", description, { multiline: true, rows: 2, max: 320, hint: "150–160 characters is ideal" })] }];
const homeSeoFields = seoGroup("home", "Home page — SEO title", "Home page — meta description");
const blogSeoFields = seoGroup("blog", "Blog page — SEO title", "Blog page — meta description");

const pickFrom = (fields, section) => (c) => Object.fromEntries(fields.map((f) => [f.name, c?.[section]?.[f.name]]));

function useContentProps() {
  const { data: content, error, refetch } = useQuery({ queryKey: ["content"], queryFn: () => api("/content").then((d) => d.content), staleTime: 2 * 60_000 });
  return { settings: content, loadError: error, onRetry: refetch, base: "/content", cacheKey: ["content"], respKey: "content" };
}

/** headings and button labels of one section */
export function SectionTexts({ section }) {
  const common = useContentProps();
  const s = TEXTS[section];
  return <SectionForm {...common} section={section} fields={s.fields} title={s.title} icon={FiLayout} map={pickFrom(s.fields, section)} />;
}

function HeroForms() {
  const common = useContentProps();
  return <SectionForm {...common} section="hero" fields={heroFields} title="Hero" icon={FiHome} map={pickFrom(heroFields, "hero")} />;
}

function IntroForms() {
  const common = useContentProps();
  return (
    <>
      <SectionForm {...common} section="intro" fields={introFields} title="Introduction" icon={FiFileText} map={pickFrom(introFields, "intro")} />
      <SectionForm {...common} section="stats" fields={statsFields} bodyIsArray title="Animated numbers" description="Counters shown next to the introduction." icon={FiBarChart2} map={(c) => ({ stats: c.stats })} />
    </>
  );
}

function MissionForms() {
  const common = useContentProps();
  return <SectionForm {...common} section="mission" fields={missionFields} title="Our mission" description="Statement and the two icon flows below it." icon={FiAward} map={pickFrom(missionFields, "mission")} />;
}

function useSettingsProps() {
  const { data: settings, error, refetch } = useSettings();
  return { settings, loadError: error, onRetry: refetch };
}

function FooterForms() {
  const common = useSettingsProps();
  return (
    <>
      <SectionTexts section="footer" />
      <SectionForm section="general" fields={footerContactFields} title="Contact details & social links" description="Shown in the footer. The first email and the WhatsApp number also appear in the contact strip." icon={FiGlobe} {...common} />
    </>
  );
}

function ContactForms() {
  const t = useT();
  return (
    <>
      <SectionTexts section="contact" />
      <Card className="p-5 text-[13.5px] leading-7 text-body-muted">
        {t("The email and WhatsApp button in this strip are edited on the Footer page.")}{" "}
        <Link href="/dashboard/home/footer" className="font-semibold text-leaf-text">{t("Open Footer")}</Link>
      </Card>
    </>
  );
}

function SeoForms({ page }) {
  const common = useContentProps();
  const fields = page === "home" ? homeSeoFields : blogSeoFields;
  return <SectionForm {...common} section="seo" fields={fields} title="Search engine & sharing" description="Title and description shown in search results and link previews (per language)." icon={FiSearch} map={(c) => ({ [page]: c.seo?.[page] })} />;
}

function IdentityForms() {
  const common = useSettingsProps();
  return <SectionForm section="general" fields={identityFields} title="Name & logo" icon={FiGlobe} {...common} />;
}

const HOME = {
  hero: { title: "Hero", subtitle: "The first screen visitors see.", Forms: HeroForms },
  intro: { title: "Intro & numbers", subtitle: "Introduction text and the animated numbers beside it.", Forms: IntroForms },
  mission: { title: "Mission", subtitle: "Statement and the two icon flows below it.", Forms: MissionForms },
  news: { title: "News", subtitle: "Headings of the news carousel. The cards come from Articles.", Forms: () => <SectionTexts section="news" /> },
  contact: { title: "Contact strip", subtitle: "The “Need a variety or advice?” strip.", Forms: ContactForms },
  footer: { title: "Footer", subtitle: "Tagline, copyright line, contact details and social links.", Forms: FooterForms },
  seo: { title: "Home SEO", subtitle: "How the home page appears in search results.", Forms: () => <SeoForms page="home" /> },
};

function Page({ title, subtitle, children }) {
  const t = useT();
  return (
    <div>
      <PageHeader title={t(title)} subtitle={t(subtitle)} />
      <div className="grid gap-5">{children}</div>
    </div>
  );
}

// "hero" lives at /dashboard/home itself
export const hasHomeSection = (slug) => slug !== "hero" && Object.hasOwn(HOME, slug);

export function HomeSection({ slug }) {
  const { title, subtitle, Forms } = HOME[slug];
  return (
    <Page title={title} subtitle={subtitle}>
      <Forms />
    </Page>
  );
}

export function BlogSection() {
  return (
    <Page title="Blog page" subtitle="Heading and search appearance of the blog page.">
      <SectionTexts section="blog" />
      <SeoForms page="blog" />
    </Page>
  );
}

export function IdentitySection() {
  return (
    <Page title="Site identity" subtitle="Name, logo and favicon used across the website.">
      <IdentityForms />
    </Page>
  );
}
