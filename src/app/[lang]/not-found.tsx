"use client";

import { SearchX } from "lucide-react";
import { useI18n } from "@/components/providers";
import { Empty, LinkButton } from "@/components/ui";

export default function NotFound() {
  const { t, href } = useI18n();
  return (
    <main className="mx-auto max-w-lg p-6 pt-24">
      <Empty
        icon={<SearchX className="size-6" aria-hidden />}
        title={t("There's no page here", "الصفحة غير موجودة")}
        action={<LinkButton href={href("/")}>{t("Go to the home page", "العودة للرئيسية")}</LinkButton>}
      >
        {t("The link may be old or mistyped.", "قد يكون الرابط قديمًا أو مكتوبًا بشكل خاطئ.")}
      </Empty>
    </main>
  );
}
