"use client";

import { SectionTexts } from "@/components/dashboard/SectionPages";
import ResourcePage, { RowThumb } from "@/components/dashboard/ResourcePage";

const fields = [
  { name: "name", type: "text", label: "Company name", required: true, max: 120 },
  { name: "logo", type: "image", label: "Logo", hint: "Transparent or white background works best", contain: true, aspect: "aspect-[16/9]" },
  { name: "logoHeight", type: "number", label: "Logo height on the site (px)", min: 24, max: 240, default: 120 },
  { name: "url", type: "url", label: "Website (optional)", placeholder: "https://", max: 300 },
  { name: "published", type: "switch", label: "Published", default: true },
];

export default function PartnersPage() {
  return (
    <ResourcePage
      resource="partners"
      intro={<SectionTexts section="partners" />}
      title="Partners"
      subtitle="The global companies Green Desert represents."
      singular="Partner"
      fields={fields}
      defaults={{ published: true, logoHeight: 120 }}
      renderItem={(p) => ({ thumb: <RowThumb media={p.logo} contain />, title: p.name, subtitle: p.url })}
    />
  );
}
