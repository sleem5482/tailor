"use client";

import Link from "next/link";
import { ClaimTag } from "@/components/brand/claim-tag";
import { Logo } from "@/components/brand/icons";
import { useI18n } from "@/components/providers";
import { LanguageToggle, ThemeToggle } from "@/components/toggles";

export function AuthFrame({ children }: { children: React.ReactNode }) {
  const { t, href } = useI18n();
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1fr_1.15fr]">
      <aside className="twill relative hidden flex-col justify-between overflow-hidden p-10 text-white lg:flex">
        <Link href={href("/")} className="w-fit">
          <Logo />
        </Link>
        <div>
          <ClaimTag
            className="mb-12 ms-2 -rotate-6"
            title={t("Claim tag", "تذكرة الاستلام")}
            code="TG-204"
            hint={t("Your pieces, tracked", "قطعك تحت المتابعة")}
          />
          <p className="max-w-md font-display text-4xl font-bold leading-tight rtl:leading-normal">
            {t("Good tailoring starts with the person down the street.", "الشغل المضبوط يبدأ من ترزي في شارعك.")}
          </p>
        </div>
        <div className="tape-ticks -mx-10 h-6 -rotate-2" aria-hidden />
      </aside>

      <div className="flex flex-col">
        <div className="flex items-center justify-between gap-2 p-4">
          <Link href={href("/")} className="lg:invisible">
            <Logo />
          </Link>
          <div className="flex">
            <LanguageToggle />
            <ThemeToggle />
          </div>
        </div>
        <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-5 pb-16 pt-4">{children}</main>
      </div>
    </div>
  );
}
