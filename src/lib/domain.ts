import type { OfferStatus, RequestStatus, ServiceType, TailorStatus } from "./types";
import type { Locale } from "./i18n";

type Label = { en: string; ar: string };

export const SERVICE_TYPES: ServiceType[] = ["alteration", "repair", "ironing"];

export const SERVICES: Record<ServiceType, Label & { blurb: Label }> = {
  alteration: {
    en: "Alteration",
    ar: "تعديل مقاس",
    blurb: {
      en: "Shorten, take in or let out so it fits the way you want.",
      ar: "تقصير أو تضييق أو توسيع ليصبح المقاس مضبوطًا عليك.",
    },
  },
  repair: {
    en: "Repair",
    ar: "تصليح",
    blurb: {
      en: "Zips, buttons, tears and seams that have come apart.",
      ar: "سوست وأزرار وقطع وخياطة مفكوكة.",
    },
  },
  ironing: {
    en: "Ironing",
    ar: "مكواة",
    blurb: {
      en: "Pressed and folded by a workshop in your own area.",
      ar: "كي وتطبيق عند ورشة في نفس منطقتك.",
    },
  },
};

export const ITEM_TYPES: Record<string, Label> = {
  shirt: { en: "Shirt", ar: "قميص" },
  trousers: { en: "Trousers", ar: "بنطلون" },
  jeans: { en: "Jeans", ar: "جينز" },
  dress: { en: "Dress", ar: "فستان" },
  skirt: { en: "Skirt", ar: "جيبة" },
  jacket: { en: "Jacket", ar: "جاكيت" },
  suit: { en: "Suit", ar: "بدلة" },
  galabeya: { en: "Galabeya", ar: "جلابية" },
  abaya: { en: "Abaya", ar: "عباية" },
};

export const itemLabel = (locale: Locale, key: string) =>
  ITEM_TYPES[key.toLowerCase()]?.[locale] ?? key;

export const serviceLabel = (locale: Locale, key: ServiceType) => SERVICES[key]?.[locale] ?? key;

export type Tone = "neutral" | "info" | "warn" | "ok" | "bad";

export const REQUEST_STATUS: Record<RequestStatus, Label & { tone: Tone }> = {
  pending: { en: "Finding tailors", ar: "نبحث عن ترزي", tone: "warn" },
  confirmed: { en: "Tailor confirmed", ar: "تم اختيار الترزي", tone: "info" },
  picked_up: { en: "Picked up", ar: "تم الاستلام", tone: "info" },
  in_progress: { en: "Being worked on", ar: "جاري الشغل", tone: "info" },
  ready: { en: "Ready to return", ar: "جاهز للتسليم", tone: "ok" },
  returned: { en: "Returned", ar: "تم الإرجاع", tone: "ok" },
  delivered: { en: "Delivered", ar: "تم التسليم", tone: "ok" },
  cancelled: { en: "Cancelled", ar: "ملغي", tone: "bad" },
  expired: { en: "No tailor answered", ar: "لم يرد أي ترزي", tone: "bad" },
};

/** Stages drawn on the measuring tape, in order. */
export const TRACK: RequestStatus[] = ["pending", "confirmed", "picked_up", "in_progress", "ready", "delivered"];

export const TRACK_LABELS: Record<string, Label> = {
  pending: { en: "Requested", ar: "الطلب" },
  confirmed: { en: "Confirmed", ar: "التأكيد" },
  picked_up: { en: "Picked up", ar: "الاستلام" },
  in_progress: { en: "In work", ar: "الشغل" },
  ready: { en: "Ready", ar: "جاهز" },
  delivered: { en: "Delivered", ar: "التسليم" },
};

export const isClosed = (status: RequestStatus) =>
  status === "delivered" || status === "cancelled" || status === "expired";

export const OFFER_STATUS: Record<OfferStatus, Label & { tone: Tone }> = {
  pending: { en: "Waiting for you", ar: "في انتظار ردك", tone: "warn" },
  accepted: { en: "Quote sent", ar: "تم إرسال عرضك", tone: "info" },
  chosen: { en: "You got the job", ar: "تم اختيارك", tone: "ok" },
  rejected: { en: "Not chosen", ar: "لم يتم اختيارك", tone: "neutral" },
  declined: { en: "Declined", ar: "مرفوض", tone: "neutral" },
  expired: { en: "Expired", ar: "انتهى الوقت", tone: "bad" },
};

export const TAILOR_STATUS: Record<TailorStatus, Label & { tone: Tone }> = {
  pending: { en: "Waiting for approval", ar: "في انتظار الموافقة", tone: "warn" },
  approved: { en: "Approved", ar: "معتمد", tone: "ok" },
  suspended: { en: "Suspended", ar: "موقوف", tone: "bad" },
};

/** README default for IRONING_MIN_ORDER_AMOUNT. The API enforces the real value. */
export const IRONING_MINIMUM_EGP = 50;
