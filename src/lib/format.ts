import type { Locale } from "./i18n";

// Latin digits in both languages, so prices and codes read the same everywhere.
const tag = (locale: Locale) => (locale === "ar" ? "ar-EG-u-nu-latn" : "en-GB");

export function money(locale: Locale, value: number | null) {
  if (value === null) return locale === "ar" ? "لم يحدد" : "Not quoted";
  const n = new Intl.NumberFormat(tag(locale), { maximumFractionDigits: 2 }).format(value);
  return locale === "ar" ? `${n} ج.م` : `EGP ${n}`;
}

export function days(locale: Locale, value: number | null) {
  if (value === null) return locale === "ar" ? "لم تحدد" : "Not set";
  if (locale === "ar") {
    if (value === 0) return "نفس اليوم";
    if (value === 1) return "يوم واحد";
    if (value === 2) return "يومان";
    return value <= 10 ? `${value} أيام` : `${value} يومًا`;
  }
  if (value === 0) return "Same day";
  return value === 1 ? "1 day" : `${value} days`;
}

export function distance(locale: Locale, km: number | null) {
  if (km === null) return locale === "ar" ? "مسافة غير معروفة" : "Distance unknown";
  const n = km < 10 ? km.toFixed(1) : String(Math.round(km));
  return locale === "ar" ? `حوالي ${n} كم` : `About ${n} km`;
}

/** The API may send timestamps without a zone suffix. Treat those as UTC. */
export function parseDate(value: string): Date | null {
  if (!value) return null;
  const zoned = /(?:z|[+-]\d{2}:?\d{2})$/i.test(value) ? value : `${value}Z`;
  const date = new Date(zoned);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function dateTime(locale: Locale, value: string) {
  const date = parseDate(value);
  if (!date) return "";
  return new Intl.DateTimeFormat(tag(locale), {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

export function timeOnly(locale: Locale, value: string) {
  const date = parseDate(value);
  if (!date) return "";
  return new Intl.DateTimeFormat(tag(locale), { hour: "numeric", minute: "2-digit" }).format(date);
}

export const shortId = (id: string) => (id.length > 8 ? id.slice(0, 8) : id);

export const initials = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0] ?? "")
    .join("")
    .toUpperCase() || "?";
