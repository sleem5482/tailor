"use client";

import { useI18n } from "@/components/providers";
import { ErrorState } from "@/components/ui";

export default function Error({ error, reset }: { error: Error; reset: () => void }) {
  const { t } = useI18n();
  return (
    <main className="mx-auto max-w-lg p-6 pt-24">
      <ErrorState error={{ ...error, message: t("Something broke on this page.", "حدث خطأ في هذه الصفحة.") }} retry={reset} />
    </main>
  );
}
