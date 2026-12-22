"use client";

import { SectionTexts } from "@/components/dashboard/SectionPages";
import ResourcePage, { RowThumb } from "@/components/dashboard/ResourcePage";
import { Badge } from "@/components/dashboard/ui";
import { pick } from "@/lib/helpers";

const fields = [
  { name: "crop", type: "select", label: "Crop", optionsKey: "crops", required: true },
  { name: "name", type: "localized", label: "Variety name", required: true, max: 120 },
  { name: "company", type: "text", label: "Producer company", hint: "Shown as “Producer: …”", dir: "ltr", max: 120 },
  { name: "image", type: "image", label: "Photo", hint: "If empty, the crop image is used" },
  { name: "desc", type: "localized", label: "Description", multiline: true, rows: 4, max: 1200 },
  { name: "season", type: "localized", label: "Growing seasons", multiline: true, rows: 2, max: 300 },
  { name: "traits", type: "array", label: "Key traits (chips)", itemLabel: "Trait", of: { type: "localized", max: 80 }, addLabel: "Add trait", max: 8 },
  { name: "color", type: "localized", label: "Color (optional)", max: 60 },
  { name: "badge", type: "localized", label: "Badge (optional)", hint: "e.g. New", max: 40 },
  { name: "note", type: "localized", label: "Note (optional)", hint: "e.g. exclusive agent", max: 160 },
  { name: "published", type: "switch", label: "Published", default: true },
];

export default function VarietiesPage() {
  return (
    <ResourcePage
      resource="varieties"
      intro={<SectionTexts section="varieties" />}
      title="Varieties"
      subtitle="Seed varieties listed on the home page, grouped by crop."
      singular="Variety"
      fields={fields}
      defaults={{ published: true }}
      refs={{ crops: { resource: "crops", label: (c, lang) => pick(c.name, lang) } }}
      filter={{ param: "crop", label: "Crop", all: "All crops", resource: "crops", labelOf: (c, lang) => pick(c.name, lang) }}
      renderItem={(v, { lang }) => ({
        thumb: <RowThumb media={v.image} />,
        title: pick(v.name, lang),
        subtitle: pick(v.desc, lang),
        badges: (
          <>
            {v.crop?.name && <Badge tone="green">{pick(v.crop.name, lang)}</Badge>}
            {v.company && <Badge>{v.company}</Badge>}
          </>
        ),
      })}
    />
  );
}
