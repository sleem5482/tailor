"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createContext, useCallback, useContext, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { CheckCircle2, CircleAlert, X } from "lucide-react";
import { translator, type Locale, type Translate } from "@/lib/i18n";

/* ---------- language ---------- */

type I18n = { locale: Locale; t: Translate; href: (path: string) => string };

const I18nContext = createContext<I18n | null>(null);

export function useI18n() {
  const value = useContext(I18nContext);
  if (!value) throw new Error("useI18n needs <Providers>");
  return value;
}

/* ---------- toasts ---------- */

type Toast = { id: number; message: string; tone: "ok" | "bad" };
type Notify = (message: string, tone?: Toast["tone"]) => void;

const ToastContext = createContext<Notify>(() => {});
export const useToast = () => useContext(ToastContext);

/* ---------- hydration ---------- */

const noop = () => () => {};
/** False while prerendering and hydrating, true once running in the browser. */
export const useHydrated = () =>
  useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );

export function Providers({ locale, children }: { locale: Locale; children: React.ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            retry: (count, error) => count < 2 && !((error as { status?: number }).status! < 500),
            refetchOnWindowFocus: true,
          },
        },
      }),
  );

  const i18n = useMemo<I18n>(
    () => ({ locale, t: translator(locale), href: (path) => `/${locale}${path === "/" ? "" : path}` }),
    [locale],
  );

  const [toasts, setToasts] = useState<Toast[]>([]);
  const counter = useRef(0);
  const dismiss = useCallback((id: number) => setToasts((all) => all.filter((t) => t.id !== id)), []);
  const notify = useCallback<Notify>(
    (message, tone = "ok") => {
      const id = ++counter.current;
      setToasts((all) => [...all.slice(-2), { id, message, tone }]);
      setTimeout(() => dismiss(id), tone === "ok" ? 4_000 : 7_000);
    },
    [dismiss],
  );

  return (
    <QueryClientProvider client={client}>
      <I18nContext value={i18n}>
        <ToastContext value={notify}>
          {children}
          <div
            aria-live="polite"
            className="pointer-events-none fixed inset-x-0 bottom-20 z-50 flex flex-col items-center gap-2 px-4 lg:bottom-6"
          >
            {toasts.map((toast) => (
              <div
                key={toast.id}
                className="pointer-events-auto flex w-full max-w-md animate-[rise_0.2s_ease-out] items-start gap-3 rounded-2xl border border-line bg-surface px-4 py-3 shadow-lift"
              >
                {toast.tone === "ok" ? (
                  <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-ok" aria-hidden />
                ) : (
                  <CircleAlert className="mt-0.5 size-5 shrink-0 text-thread" aria-hidden />
                )}
                <p className="flex-1 text-sm font-medium">{toast.message}</p>
                <button
                  type="button"
                  onClick={() => dismiss(toast.id)}
                  aria-label={i18n.t("Dismiss", "إغلاق")}
                  className="rounded-md p-0.5 text-muted hover:text-ink"
                >
                  <X className="size-4" aria-hidden />
                </button>
              </div>
            ))}
          </div>
        </ToastContext>
      </I18nContext>
    </QueryClientProvider>
  );
}
