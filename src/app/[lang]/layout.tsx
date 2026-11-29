import "@fontsource-variable/alexandria";
import "@fontsource/ibm-plex-sans-arabic/400.css";
import "@fontsource/ibm-plex-sans-arabic/500.css";
import "@fontsource/ibm-plex-sans-arabic/600.css";
import "@fontsource/ibm-plex-sans-arabic/700.css";
import "../globals.css";

import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { Providers } from "@/components/providers";
import { dirOf, isLocale, locales } from "@/lib/i18n";

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: LayoutProps<"/[lang]">): Promise<Metadata> {
  const arabic = (await params).lang === "ar";
  return {
    title: {
      default: arabic ? "TailorEG، ترزي لحد بابك" : "TailorEG: your tailor, around the corner",
      template: "%s | TailorEG",
    },
    description: arabic
      ? "اطلب تعديل أو تصليح أو مكواة من ترزية قريبين منك، وقارن العروض واختر."
      : "Request alterations, repairs or ironing from nearby tailors in Egypt, compare quotes and choose.",
  };
}

export const viewport: Viewport = {
  themeColor: "#17224f",
};

// Runs before first paint so the saved theme never flashes.
const themeScript = `try{var t=localStorage.getItem("teg_theme")}catch(e){}document.documentElement.dataset.theme=t||(matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light")`;

export default async function RootLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();

  return (
    <html lang={lang} dir={dirOf(lang)} data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <Providers locale={lang}>{children}</Providers>
      </body>
    </html>
  );
}
