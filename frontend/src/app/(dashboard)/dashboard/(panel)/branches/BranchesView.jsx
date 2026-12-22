"use client";

import { SectionTexts } from "@/components/dashboard/SectionPages";
import ResourcePage from "@/components/dashboard/ResourcePage";
import { Badge } from "@/components/dashboard/ui";
import { FiMapPin } from "react-icons/fi";
import { pick } from "@/lib/helpers";

const fields = [
  { name: "city", type: "localized", label: "City / governorate", required: true, max: 80 },
  { name: "address", type: "localized", label: "Address", multiline: true, rows: 2, max: 300 },
  { name: "phones", type: "strings", label: "Phone numbers", inputType: "tel", dir: "ltr", addLabel: "Add phone" },
  { name: "mapUrl", type: "url", label: "Map link (optional)", placeholder: "https://maps.google.com/…", max: 500 },
  { name: "main", type: "switch", label: "Main headquarters", hint: "Shows the “Headquarters” tag" },
  { name: "published", type: "switch", label: "Published", default: true },
];

export default function BranchesPage() {
  return (
    <ResourcePage
      resource="branches"
      intro={<SectionTexts section="branches" />}
      title="Branches"
      subtitle="Offices and branches shown on the home page."
      singular="Branch"
      fields={fields}
      defaults={{ published: true }}
      renderItem={(b, { lang }) => ({
        thumb: <div className="grid h-16 w-20 flex-none place-items-center rounded-xl bg-mist text-leaf-text"><FiMapPin size={24} /></div>,
        title: pick(b.city, lang),
        subtitle: [pick(b.address, lang), (b.phones || []).join(" · ")].filter(Boolean).join(" — "),
        badges: b.main ? <Badge tone="green">HQ</Badge> : null,
      })}
    />
  );
}
