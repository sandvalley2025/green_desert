"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { QueryClient, QueryClientProvider, useQuery, useQueryClient } from "@tanstack/react-query";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { FiAlertCircle, FiCheckCircle, FiX } from "react-icons/fi";
import { api, ApiError } from "@/lib/dash/api";
import { AR } from "@/lib/dash/ar";

/* ---------------------------------------------------------------- language */
const LangCtx = createContext({ lang: "en", setLang: () => {}, t: (s) => s });
export const useLang = () => useContext(LangCtx);
export const useT = () => useContext(LangCtx).t;

// Dashboard language lives in localStorage; useSyncExternalStore keeps SSR ("en") and the client consistent.
const langListeners = new Set();
const readLang = () => {
  try {
    return localStorage.getItem("gd_dash_lang") === "ar" ? "ar" : "en";
  } catch {
    return "en";
  }
};
const subscribeLang = (cb) => {
  langListeners.add(cb);
  window.addEventListener("storage", cb);
  return () => (langListeners.delete(cb), window.removeEventListener("storage", cb));
};

function LangProvider({ children }) {
  const lang = useSyncExternalStore(subscribeLang, readLang, () => "en");
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
  }, [lang]);
  const setLang = useCallback((l) => {
    try {
      localStorage.setItem("gd_dash_lang", l);
    } catch {}
    langListeners.forEach((cb) => cb());
  }, []);
  const t = useCallback(
    (s, vars) => {
      // Debug aid: `window.__gdMissing = new Set()` collects strings that still lack an Arabic translation.
      if (lang === "ar" && !AR[s] && typeof window !== "undefined") window.__gdMissing?.add(s);
      let out = lang === "ar" ? AR[s] || s : s;
      if (vars) out = out.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? "");
      return out;
    },
    [lang],
  );
  const value = useMemo(() => ({ lang, setLang, t }), [lang, setLang, t]);
  return <LangCtx.Provider value={value}>{children}</LangCtx.Provider>;
}

/* ------------------------------------------------------------------- toast */
const ToastCtx = createContext({ success: () => {}, error: () => {} });
export const useToast = () => useContext(ToastCtx);

function ToastProvider({ children }) {
  const [items, setItems] = useState([]);
  const push = useCallback((type, text) => {
    const id = Math.random().toString(36).slice(2);
    setItems((l) => [...l, { id, type, text }]);
    setTimeout(() => setItems((l) => l.filter((x) => x.id !== id)), type === "error" ? 6000 : 3500);
  }, []);
  const api_ = useMemo(() => ({ success: (m) => push("success", m), error: (m) => push("error", m) }), [push]);
  return (
    <ToastCtx.Provider value={api_}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-4 z-[100] flex flex-col items-center gap-2 px-4" aria-live="polite">
        <AnimatePresence>
          {items.map((i) => (
            <motion.div
              key={i.id}
              layout
              initial={{ opacity: 0, y: 16, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              className={`pointer-events-auto flex max-w-md items-start gap-2.5 rounded-xl px-4 py-3 text-sm font-medium text-white shadow-lg ${i.type === "error" ? "bg-red-700" : "bg-forest-deep"}`}
              role={i.type === "error" ? "alert" : "status"}
            >
              {i.type === "error" ? <FiAlertCircle className="mt-0.5 flex-none" size={17} /> : <FiCheckCircle className="mt-0.5 flex-none text-leaf" size={17} />}
              <span className="min-w-0 flex-1">{i.text}</span>
              <button type="button" aria-label="Close" onClick={() => setItems((l) => l.filter((x) => x.id !== i.id))} className="cursor-pointer opacity-70 hover:opacity-100">
                <FiX size={16} />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastCtx.Provider>
  );
}

/* -------------------------------------------------------------------- auth */
const AuthCtx = createContext({ admin: null, loading: true });
export const useAuth = () => useContext(AuthCtx);

export function AuthProvider({ children }) {
  const qc = useQueryClient();
  const q = useQuery({
    queryKey: ["me"],
    queryFn: () => api("/auth/me").then((d) => d.admin),
    staleTime: 5 * 60_000,
    retry: false,
  });
  const logout = useCallback(async () => {
    try {
      await api("/auth/logout", { method: "POST", auth: false });
    } catch {}
    qc.clear();
    window.location.href = `${window.location.origin}/dashboard/login`; // hard navigation: drops every in-memory cache
  }, [qc]);
  const value = useMemo(
    () => ({ admin: q.data || null, loading: q.isPending, unauthorized: q.error instanceof ApiError && q.error.status === 401, logout, error: q.error }),
    [q.data, q.isPending, q.error, logout],
  );
  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>;
}

/* -------------------------------------------------------------------- root */
export default function Providers({ children }) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            // Switching tabs reuses cached data instantly; it is refreshed in the background once stale.
            staleTime: 60_000,
            gcTime: 30 * 60_000,
            refetchOnWindowFocus: false,
            retry: (count, err) => !(err instanceof ApiError && err.status >= 400 && err.status < 500) && count < 1,
          },
        },
      }),
  );
  return (
    <MotionConfig reducedMotion="user">
      <QueryClientProvider client={client}>
        <LangProvider>
          <ToastProvider>{children}</ToastProvider>
        </LangProvider>
      </QueryClientProvider>
    </MotionConfig>
  );
}
