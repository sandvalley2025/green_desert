"use client";

import { SectionTexts } from "@/components/dashboard/SectionPages";
import ResourcePage, { RowThumb } from "@/components/dashboard/ResourcePage";
import { Badge } from "@/components/dashboard/ui";
import { pick } from "@/lib/helpers";

const BADGES = ["cucumber", "tomato", "pepper", "melon", "squash"].map((b) => ({ value: b, label: b.charAt(0).toUpperCase() + b.slice(1), raw: true }));

const fields = [
  { name: "name", type: "localized", label: "Name", required: true, max: 80 },
  { name: "key", type: "text", label: "Key (URL-safe id)", hint: "Lowercase letters, numbers and dashes, e.g. cucumber. Used to link varieties to this crop.", required: true, dir: "ltr", max: 40 },
  { name: "desc", type: "localized", label: "Short description", multiline: true, rows: 3, max: 600 },
  { name: "image", type: "image", label: "Card image", hint: "Tall photo shown in the crops accordion", aspect: "aspect-[3/4]" },
  { name: "badge", type: "select", label: "Icon badge", options: BADGES, placeholder: false },
  { name: "published", type: "switch", label: "Published", default: true },
];

export default function CropsPage() {
  return (
    <ResourcePage
      resource="crops"
      intro={<SectionTexts section="crops" />}
      title="Crops"
      subtitle="The cards in the “Our varieties” accordion on the home page."
      singular="Crop"
      fields={fields}
      defaults={{ published: true, badge: "cucumber" }}
      renderItem={(c, { lang }) => ({
        thumb: <RowThumb media={c.image} />,
        title: pick(c.name, lang),
        subtitle: pick(c.desc, lang),
        badges: <Badge tone="green">{c.key}</Badge>,
      })}
    />
  );
}
