"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { FiArrowRight, FiBriefcase, FiFileText, FiImage, FiLayers, FiMail, FiMapPin, FiPackage } from "react-icons/fi";
import { api } from "@/lib/dash/api";
import { fmtDateTime } from "@/lib/dash/utils";
import { useAuth, useLang, useT } from "@/components/dashboard/Providers";
import { Badge, Card, PageHeader, Skeleton } from "@/components/dashboard/ui";

const COUNTS = [
  ["varieties", "Varieties", FiPackage],
  ["crops", "Crops", FiLayers],
  ["articles", "Articles", FiFileText],
  ["partners", "Partners", FiBriefcase],
  ["branches", "Branches", FiMapPin],
  ["media", "Images", FiImage],
];

export default function Overview() {
  const t = useT();
  const { lang } = useLang();
  const { admin } = useAuth();
  const { data, isPending } = useQuery({
    queryKey: ["overview"],
    queryFn: async () => {
      const [counts, msgs] = await Promise.all([
        Promise.all(COUNTS.map(([r]) => api(`/${r}?limit=1`).then((d) => [r, d.total]))),
        api("/messages?limit=5"),
      ]);
      return { counts: Object.fromEntries(counts), messages: msgs };
    },
  });

  return (
    <div>
      <PageHeader title={t("Welcome, {name}", { name: admin?.name || "" })} subtitle={t("Here is what is happening on your website.")} />

      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
        {COUNTS.map(([r, label, Icon]) => (
          <Link key={r} href={`/dashboard/${r}`} className="group no-underline">
            <Card className="p-4 transition-all group-hover:-translate-y-0.5 group-hover:border-leaf group-hover:shadow-md">
              <Icon size={20} className="text-leaf-text" aria-hidden="true" />
              <div className="mt-3 font-heading text-3xl font-extrabold leading-none text-forest-deep">{isPending ? <Skeleton className="h-8 w-12" /> : data.counts[r]}</div>
              <div className="mt-1 text-[13.5px] font-semibold text-soft">{t(label)}</div>
            </Card>
          </Link>
        ))}
      </div>

      <div className="mt-6">
        <Card className="p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="m-0 flex items-center gap-2 font-heading text-lg font-bold text-forest-deep"><FiMail size={18} /> {t("Latest messages")}</h2>
            <Link href="/dashboard/messages" className="inline-flex items-center gap-1 text-[13.5px] font-semibold text-leaf-text no-underline hover:underline">{t("View all")} <FiArrowRight className="rtl:-scale-x-100" /></Link>
          </div>
          {isPending ? (
            <div className="grid gap-2">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-14" />)}</div>
          ) : data.messages.items.length === 0 ? (
            <p className="py-8 text-center text-sm text-soft">{t("No messages yet.")}</p>
          ) : (
            <ul className="m-0 grid list-none gap-1 p-0">
              {data.messages.items.map((m) => (
                <li key={m._id}>
                  <Link href="/dashboard/messages" className="flex items-start gap-3 rounded-xl px-2.5 py-2.5 no-underline hover:bg-mist">
                    <span className={`mt-2 h-2.5 w-2.5 flex-none rounded-full ${m.read ? "bg-line" : "bg-leaf-dark"}`} />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2"><span className="truncate text-[14.5px] font-bold text-forest-deep">{m.name}</span>{!m.read && <Badge tone="green">{t("New")}</Badge>}</span>
                      <span className="line-clamp-1 text-[13.5px] text-soft">{m.subject || m.message}</span>
                    </span>
                    <span className="flex-none text-[12px] text-soft">{fmtDateTime(m.createdAt, lang)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
