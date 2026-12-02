"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AnimatePresence, motion } from "framer-motion";
import {
  FiBriefcase, FiExternalLink, FiFileText, FiGrid, FiHome, FiImage, FiLayers, FiLogOut, FiMail, FiMapPin, FiMenu, FiPackage, FiSettings, FiUser, FiX,
} from "react-icons/fi";
import { api } from "@/lib/dash/api";
import { PREFETCH, fetchList, listKey } from "@/lib/dash/queries";
import { AuthProvider, useAuth, useLang, useT } from "./Providers";
import { ConfirmProvider, Spinner, cx } from "./ui";

const NAV = [
  { href: "/dashboard", label: "Overview", icon: FiGrid, exact: true },
  { href: "/dashboard/home", label: "Home page", icon: FiHome },
  { href: "/dashboard/crops", label: "Crops", icon: FiLayers },
  { href: "/dashboard/varieties", label: "Varieties", icon: FiPackage },
  { href: "/dashboard/partners", label: "Partners", icon: FiBriefcase },
  { href: "/dashboard/branches", label: "Branches", icon: FiMapPin },
  { href: "/dashboard/articles", label: "Articles", icon: FiFileText },
  { href: "/dashboard/media", label: "Media library", icon: FiImage },
  { href: "/dashboard/messages", label: "Messages", icon: FiMail, badge: true },
  { href: "/dashboard/settings", label: "Settings", icon: FiSettings },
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

  const warm = (href) => {
    router.prefetch(href);
    const p = PREFETCH[href];
    if (p) qc.prefetchQuery({ queryKey: listKey(p[0], p[1]), queryFn: () => fetchList(p[0], p[1]) });
  };

  return (
    <nav aria-label={t("Dashboard")} className="flex flex-1 flex-col gap-0.5 overflow-y-auto px-3 pb-4">
      {NAV.map((n) => {
        const active = n.exact ? pathname === n.href : pathname.startsWith(n.href);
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
              "relative flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-[14.5px] font-semibold no-underline transition-colors",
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

function Guard({ children }) {
  const { admin, loading, unauthorized, logout, error } = useAuth();
  useEffect(() => {
    if (!loading && !admin && unauthorized) logout();
  }, [loading, admin, unauthorized, logout]);
  if (loading || (!admin && unauthorized)) {
    return (
      <div className="grid min-h-screen place-items-center bg-cream text-forest" role="status" aria-label="Loading">
        <Spinner size={30} />
      </div>
    );
  }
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
  return <Panel>{children}</Panel>;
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
