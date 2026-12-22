"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useIsFetching, useQuery, useQueryClient } from "@tanstack/react-query";
import { AnimatePresence, motion } from "framer-motion";
import {
  FiAward, FiBarChart2, FiBookOpen, FiBriefcase, FiExternalLink, FiFileText, FiGlobe, FiGrid, FiHome, FiImage, FiLayers, FiLayout, FiLogOut, FiMail,
  FiMapPin, FiMenu, FiPackage, FiPhone, FiRss, FiSearch, FiSettings, FiUser, FiX,
} from "react-icons/fi";
import { api } from "@/lib/dash/api";
import { PREFETCH, fetchList, listKey } from "@/lib/dash/queries";
import { AuthProvider, useAuth, useLang, useT } from "./Providers";
import { ConfirmProvider, cx } from "./ui";
import LoaderScreen, { LOADER_FADE_MS } from "@/components/site/LoaderScreen";

// Grouped by website page; the "Home page" entries follow the order of the sections on the site.
const NAV = [
  { items: [{ href: "/dashboard", label: "Overview", icon: FiGrid, exact: true }] },
  {
    title: "Home page",
    items: [
      { href: "/dashboard/home", label: "Hero", icon: FiHome, exact: true },
      { href: "/dashboard/home/intro", label: "Intro & numbers", icon: FiBarChart2 },
      { href: "/dashboard/home/mission", label: "Mission", icon: FiAward },
      { href: "/dashboard/crops", label: "Crops", icon: FiLayers },
      { href: "/dashboard/varieties", label: "Varieties", icon: FiPackage },
      { href: "/dashboard/partners", label: "Partners", icon: FiBriefcase },
      { href: "/dashboard/branches", label: "Branches", icon: FiMapPin },
      { href: "/dashboard/home/news", label: "News", icon: FiRss },
      { href: "/dashboard/home/contact", label: "Contact strip", icon: FiPhone },
      { href: "/dashboard/home/footer", label: "Footer", icon: FiLayout },
      { href: "/dashboard/home/seo", label: "Home SEO", icon: FiSearch },
    ],
  },
  {
    title: "Blog",
    items: [
      { href: "/dashboard/blog", label: "Blog page", icon: FiBookOpen },
      { href: "/dashboard/articles", label: "Articles", icon: FiFileText },
    ],
  },
  {
    title: "Website",
    items: [
      { href: "/dashboard/identity", label: "Site identity", icon: FiGlobe },
      { href: "/dashboard/media", label: "Media library", icon: FiImage },
      { href: "/dashboard/messages", label: "Messages", icon: FiMail, badge: true },
      { href: "/dashboard/settings", label: "Settings", icon: FiSettings },
    ],
  },
];

function Brand() {
  return (
    <Link href="/dashboard" className="block px-4 py-4 no-underline">
      <span className="flex items-center justify-center rounded-2xl bg-[#FAF8F3] px-4 py-2.5">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/logo.png" alt="Green Desert" className="block h-11 w-auto" />
      </span>
      <span className="mt-2 block text-center text-[11px] font-bold uppercase tracking-[0.2em] text-[#9DB38A]">CMS</span>
    </Link>
  );
}

function SideNav({ onNavigate }) {
  const t = useT();
  const pathname = usePathname();
  const router = useRouter();
  const qc = useQueryClient();
  const unread = useQuery({
    queryKey: ["messages", "unread"],
    queryFn: () => api("/messages/unread-count"),
    refetchInterval: 60_000,
    staleTime: 30_000,
  });

  const isActive = (n) => pathname === n.href || (!n.exact && pathname.startsWith(n.href + "/"));
  // the list is long: keep the current entry in view after a reload or a link from elsewhere
  const ref = useRef(null);
  useEffect(() => {
    ref.current?.querySelector('[aria-current="page"]')?.scrollIntoView({ block: "nearest" });
  }, [pathname]);

  const warm = (href) => {
    router.prefetch(href);
    const p = PREFETCH[href];
    if (p) qc.prefetchQuery({ queryKey: listKey(p[0], p[1]), queryFn: () => fetchList(p[0], p[1]) });
  };

  return (
    <nav ref={ref} aria-label={t("Dashboard")} className="flex flex-1 flex-col gap-0.5 overflow-y-auto px-3 pb-4">
      {NAV.map((group, gi) => (
        <div key={group.title || gi} className="flex flex-col gap-0.5">
          {group.title && <div className="px-3.5 pb-1 pt-4 text-[11px] font-bold uppercase text-[#9DB38A] ltr:tracking-[0.14em]">{t(group.title)}</div>}
          {group.items.map((n) => {
            const active = isActive(n);
            const count = n.badge ? unread.data?.unread : 0;
            return (
              <Link
                key={n.href}
                href={n.href}
                onMouseEnter={() => warm(n.href)}
                onFocus={() => warm(n.href)}
                onClick={onNavigate}
                aria-current={active ? "page" : undefined}
                className={cx(
                  "relative flex items-center gap-3 rounded-xl px-3.5 py-2 text-[14.5px] font-semibold no-underline transition-colors",
                  active ? "text-white" : "text-[#C7D6B8] hover:bg-white/5 hover:text-white",
                )}
              >
                {active && <motion.span layoutId="side-active" className="absolute inset-0 rounded-xl bg-white/10 ring-1 ring-leaf/40" transition={{ type: "spring", duration: 0.4, bounce: 0.15 }} />}
                <n.icon size={18} className={cx("relative", active && "text-leaf")} aria-hidden="true" />
                <span className="relative flex-1">{t(n.label)}</span>
                {count > 0 && <span className="relative rounded-full bg-leaf px-2 py-0.5 text-[11.5px] font-bold text-ink-green">{count > 99 ? "99+" : count}</span>}
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}

function Panel({ children }) {
  const t = useT();
  const { lang, setLang } = useLang();
  const { admin, logout } = useAuth();
  const pathname = usePathname();
  // drawer is "open for this path": navigating anywhere closes it without an effect
  const [openAt, setOpenAt] = useState(null);
  const open = openAt === pathname;
  const setOpen = (v) => setOpenAt(v ? pathname : null);

  return (
    <div className="min-h-screen bg-cream lg:ps-[268px]">
      {/* desktop sidebar */}
      <aside className="fixed inset-y-0 start-0 z-30 hidden w-[268px] flex-col bg-forest-deep lg:flex">
        <Brand />
        <SideNav />
        <div className="border-t border-white/10 p-3">
          <Link href="/dashboard/account" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-[#C7D6B8] no-underline hover:bg-white/5 hover:text-white">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-leaf/90 font-bold text-ink-green">{(admin?.name || "A")[0].toUpperCase()}</span>
            <span className="min-w-0 flex-1 leading-tight">
              <span className="block truncate text-[14px] font-semibold text-white">{admin?.name}</span>
              <span className="block truncate text-[12px]" dir="ltr">{admin?.email}</span>
            </span>
          </Link>
        </div>
      </aside>

      {/* mobile drawer */}
      <AnimatePresence>
        {open && (
          <>
            <motion.div className="fixed inset-0 z-40 bg-ink-green/60 lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)} />
            <motion.aside
              className="fixed inset-y-0 start-0 z-50 flex w-[280px] flex-col bg-forest-deep lg:hidden"
              initial={{ x: lang === "ar" ? 300 : -300 }}
              animate={{ x: 0 }}
              exit={{ x: lang === "ar" ? 300 : -300 }}
              transition={{ type: "tween", duration: 0.25 }}
            >
              <div className="flex items-center justify-between">
                <Brand />
                <button type="button" aria-label={t("Close")} onClick={() => setOpen(false)} className="me-3 grid h-9 w-9 cursor-pointer place-items-center rounded-full text-white hover:bg-white/10">
                  <FiX size={20} />
                </button>
              </div>
              <SideNav onNavigate={() => setOpen(false)} />
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-line/80 bg-cream/90 px-4 py-3 backdrop-blur sm:px-6 lg:px-8">
          <button type="button" onClick={() => setOpen(true)} aria-label={t("Menu")} className="grid h-10 w-10 cursor-pointer place-items-center rounded-xl border border-line bg-white text-forest-deep lg:hidden">
            <FiMenu size={19} />
          </button>
          <div className="ms-auto flex items-center gap-2">
            <a href="/en" target="_blank" rel="noopener noreferrer" className="hidden items-center gap-1.5 rounded-xl border border-line bg-white px-3.5 py-2 text-[13.5px] font-semibold text-forest-deep no-underline hover:border-leaf sm:inline-flex">
              <FiExternalLink size={14} /> {t("View website")}
            </a>
            <div className="inline-flex rounded-xl border border-line bg-white p-0.5" role="group" aria-label={t("Language")}>
              {[["en", "EN"], ["ar", "عربي"]].map(([l, label]) => (
                <button key={l} type="button" onClick={() => setLang(l)} aria-pressed={lang === l} className={cx("cursor-pointer rounded-lg px-3 py-1.5 text-[13px] font-bold", lang === l ? "bg-forest text-white" : "text-forest-deep hover:bg-mist")}>
                  {label}
                </button>
              ))}
            </div>
            <Link href="/dashboard/account" aria-label={t("Account")} className="grid h-10 w-10 place-items-center rounded-xl border border-line bg-white text-forest-deep hover:border-leaf lg:hidden">
              <FiUser size={17} />
            </Link>
            <button type="button" onClick={logout} className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-line bg-white px-3.5 py-2 text-[13.5px] font-semibold text-forest-deep hover:border-red-300 hover:text-red-700">
              <FiLogOut size={15} className="rtl:-scale-x-100" /> <span className="hidden sm:inline">{t("Sign out")}</span>
            </button>
          </div>
        </header>
        <main className="mx-auto w-full max-w-[1280px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</main>
      </div>
    </div>
  );
}

// Both languages are rendered and the page direction picks one: the dashboard language is applied to <html>
// before first paint (layout init script), so there is no English → Arabic flash while React hydrates.
const both = (en, ar) => (
  <>
    <span className="rtl:hidden">{en}</span>
    <span className="ltr:hidden">{ar}</span>
  </>
);
function DashLoader({ leaving }) {
  return <LoaderScreen label={both("Loading your dashboard…", "جاري تحميل لوحة التحكم…")} hint={both("Fetching the latest content", "نجلب أحدث المحتوى")} leaving={leaving} />;
}

const FIRST_DATA_MAX_MS = 2_500; // after sign-in is confirmed, wait at most this long for the first page's data

function Guard({ children }) {
  const { admin, loading, unauthorized, logout, error } = useAuth();
  const fetching = useIsFetching();
  const [phase, setPhase] = useState("shown"); // loader over the panel: shown → leaving → gone (once per full load)
  useEffect(() => {
    if (!loading && !admin && unauthorized) logout();
  }, [loading, admin, unauthorized, logout]);
  // signed in: keep the loader until the first page's queries have settled (short debounce, since they start
  // right after the panel mounts), or the cap — then fade it out
  useEffect(() => {
    if (phase !== "shown" || !admin || fetching) return;
    const id = setTimeout(() => setPhase("leaving"), 150);
    return () => clearTimeout(id);
  }, [admin, fetching, phase]);
  useEffect(() => {
    if (!admin) return;
    const id = setTimeout(() => setPhase((p) => (p === "shown" ? "leaving" : p)), FIRST_DATA_MAX_MS);
    return () => clearTimeout(id);
  }, [admin]);
  useEffect(() => {
    if (phase !== "leaving") return;
    const id = setTimeout(() => setPhase("gone"), LOADER_FADE_MS);
    return () => clearTimeout(id);
  }, [phase]);

  if (loading || (!admin && unauthorized)) return <DashLoader />;
  if (!admin) {
    return (
      <div className="grid min-h-screen place-items-center bg-cream p-6 text-center">
        <div>
          <p className="font-heading text-xl font-bold text-forest-deep">Can&apos;t reach the server</p>
          <p className="text-sm text-soft">{error?.message}</p>
          <button type="button" onClick={() => window.location.reload()} className="mt-4 cursor-pointer rounded-xl bg-forest px-5 py-2.5 font-semibold text-white">Retry</button>
        </div>
      </div>
    );
  }
  return (
    <>
      <Panel>{children}</Panel>
      {phase !== "gone" && <DashLoader leaving={phase === "leaving"} />}
    </>
  );
}

export default function Shell({ children }) {
  return (
    <AuthProvider>
      <ConfirmProvider>
        <Guard>{children}</Guard>
      </ConfirmProvider>
    </AuthProvider>
  );
}
