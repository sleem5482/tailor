export const locales = ["en", "ar"] as const;
export type Locale = (typeof locales)[number];

export const isLocale = (value: string): value is Locale => (locales as readonly string[]).includes(value);

export const dirOf = (locale: Locale) => (locale === "ar" ? "rtl" : "ltr");

/** Inline bilingual copy: `t("Sign in", "تسجيل الدخول")`. */
export type Translate = (en: string, ar: string) => string;

export const translator =
  (locale: Locale): Translate =>
  (en, ar) =>
    locale === "ar" ? ar : en;

export const LANG_COOKIE = "teg_lang";
