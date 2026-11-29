"use client";

import clsx from "clsx";
import { Languages, Moon, Sun } from "lucide-react";
import { useI18n } from "@/components/providers";
import { LANG_COOKIE } from "@/lib/i18n";

const base = "inline-flex min-h-10 items-center justify-center gap-2 rounded-xl px-3 text-sm font-semibold hover:bg-current/10";

export function LanguageToggle({ className }: { className?: string }) {
  const { locale } = useI18n();
  const next = locale === "en" ? "ar" : "en";
  return (
    <button
      type="button"
      lang={next}
      className={clsx(base, className)}
      onClick={() => {
        document.cookie = `${LANG_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
        const { pathname, search } = window.location;
        window.location.assign(pathname.replace(/^\/(en|ar)(?=\/|$)/, `/${next}`) + search);
      }}
    >
      <Languages className="size-4.5" aria-hidden />
      {next === "ar" ? "العربية" : "English"}
    </button>
  );
}

export function ThemeToggle({ className }: { className?: string }) {
  const { t } = useI18n();
  return (
    <button
      type="button"
      className={clsx(base, "min-w-10", className)}
      aria-label={t("Switch between light and dark", "التبديل بين الفاتح والداكن")}
      onClick={() => {
        const root = document.documentElement;
        const next = root.dataset.theme === "dark" ? "light" : "dark";
        root.dataset.theme = next;
        try {
          localStorage.setItem("teg_theme", next);
        } catch {
          // Private windows can refuse storage; the choice then lasts for this page.
        }
      }}
    >
      <Moon className="size-4.5 dark:hidden" aria-hidden />
      <Sun className="hidden size-4.5 dark:block" aria-hidden />
    </button>
  );
}
