/**
 * Approximate neighbourhood centres, used to pre-fill coordinates.
 * Users can refine them with "Use my location".
 */
export type Area = { value: string; ar: string; city: string; latitude: number; longitude: number };

export const AREAS: Area[] = [
  { value: "Maadi", ar: "المعادي", city: "Cairo", latitude: 29.9602, longitude: 31.2569 },
  { value: "Zamalek", ar: "الزمالك", city: "Cairo", latitude: 30.0609, longitude: 31.2197 },
  { value: "Downtown", ar: "وسط البلد", city: "Cairo", latitude: 30.0444, longitude: 31.2357 },
  { value: "Nasr City", ar: "مدينة نصر", city: "Cairo", latitude: 30.0561, longitude: 31.3301 },
  { value: "Heliopolis", ar: "مصر الجديدة", city: "Cairo", latitude: 30.0875, longitude: 31.3241 },
  { value: "New Cairo", ar: "القاهرة الجديدة", city: "Cairo", latitude: 30.0074, longitude: 31.4913 },
  { value: "Shubra", ar: "شبرا", city: "Cairo", latitude: 30.1093, longitude: 31.2447 },
  { value: "Dokki", ar: "الدقي", city: "Giza", latitude: 30.0385, longitude: 31.2125 },
  { value: "Mohandessin", ar: "المهندسين", city: "Giza", latitude: 30.0566, longitude: 31.2004 },
  { value: "Haram", ar: "الهرم", city: "Giza", latitude: 29.9932, longitude: 31.1487 },
  { value: "6th of October", ar: "6 أكتوبر", city: "Giza", latitude: 29.9737, longitude: 30.9506 },
  { value: "Smouha", ar: "سموحة", city: "Alexandria", latitude: 31.2156, longitude: 29.9553 },
];

export const findArea = (value: string) => AREAS.find((a) => a.value.toLowerCase() === value.toLowerCase());

export const areaLabel = (locale: "en" | "ar", value: string) =>
  locale === "ar" ? (findArea(value)?.ar ?? value) : value;

const CITIES_AR: Record<string, string> = { cairo: "القاهرة", giza: "الجيزة", alexandria: "الإسكندرية" };

export const cityLabel = (locale: "en" | "ar", value: string) =>
  locale === "ar" ? (CITIES_AR[value.toLowerCase()] ?? value) : value;
