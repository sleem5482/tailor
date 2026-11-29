import type { Metadata } from "next";
import { lang } from "next/root-params";

/** Localised page title: `export const generateMetadata = titled("Jobs", "الشغل")`. */
export const titled = (en: string, ar: string) => async (): Promise<Metadata> => ({
  title: (await lang()) === "ar" ? ar : en,
});
