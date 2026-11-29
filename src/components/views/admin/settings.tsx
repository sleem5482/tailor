"use client";

import { Settings as Cog } from "lucide-react";
import { useState } from "react";
import { useI18n, useToast } from "@/components/providers";
import { Button, controlClass, Empty, ErrorState, PageHeader, PageSkeleton, Panel } from "@/components/ui";
import { api } from "@/lib/api";
import { useAction, useSettings } from "@/lib/queries";
import type { Setting } from "@/lib/types";

const KNOWN: Record<string, { en: string; ar: string; help: [string, string] }> = {
  OFFER_TIMEOUT_MINUTES: {
    en: "Offer timeout (minutes)",
    ar: "مهلة الرد (دقيقة)",
    help: ["How long tailors have before the search widens or expires.", "المدة قبل توسيع البحث أو انتهاء الطلب."],
  },
  MAX_OFFERS_PER_REQUEST: {
    en: "Tailors notified per request",
    ar: "عدد الترزية لكل طلب",
    help: ["The most tailors who receive one request.", "أقصى عدد ترزية يصلهم الطلب."],
  },
  RADIUS_WIDEN_FACTOR: {
    en: "Radius multiplier",
    ar: "معامل توسيع النطاق",
    help: ["Applied once when nobody answers in time.", "يطبق مرة واحدة عند عدم الرد."],
  },
  IRONING_MIN_ORDER_AMOUNT: {
    en: "Minimum ironing order (EGP)",
    ar: "الحد الأدنى للمكواة (ج.م)",
    help: ["Smaller ironing requests are refused.", "ترفض طلبات المكواة الأقل من ذلك."],
  },
};

export function AdminSettings() {
  const { t } = useI18n();
  const settings = useSettings();
  return (
    <>
      <PageHeader title={t("Settings", "الإعدادات")} description={t("Changes apply to new requests.", "التغييرات تطبق على الطلبات الجديدة.")} />
      {settings.isPending && <PageSkeleton />}
      {settings.error && !settings.data && <ErrorState error={settings.error} retry={() => settings.refetch()} />}
      {settings.data?.length === 0 && <Empty icon={<Cog className="size-6" aria-hidden />} title={t("No settings to show", "لا توجد إعدادات")} />}
      <ul className="max-w-2xl space-y-3">
        {settings.data?.map((setting) => (
          <li key={setting.key}>
            <SettingRow setting={setting} />
          </li>
        ))}
      </ul>
    </>
  );
}

function SettingRow({ setting }: { setting: Setting }) {
  const { t, locale } = useI18n();
  const notify = useToast();
  const [draft, setDraft] = useState<string | null>(null);
  const value = draft ?? setting.value;
  const known = KNOWN[setting.key] ?? KNOWN[setting.key.toUpperCase()];
  const save = useAction(
    (next: string) => api(`admin/settings/${encodeURIComponent(setting.key)}`, { method: "PUT", body: { value: next } }),
    ["settings"],
    () => {
      setDraft(null);
      notify(t("Setting saved", "تم حفظ الإعداد"));
    },
  );
  const help = known ? known.help[locale === "ar" ? 1 : 0] : setting.description;

  return (
    <Panel>
      <form
        className="flex flex-wrap items-center gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          save.mutate(value.trim(), { onError: (e) => notify(e.message, "bad") });
        }}
      >
        <div className="min-w-56 flex-1">
          <label htmlFor={setting.key} className="block font-display font-semibold">
            {known?.[locale] ?? setting.key}
          </label>
          {help && <p className="text-sm text-muted">{help}</p>}
        </div>
        <input id={setting.key} dir="ltr" required value={value} onChange={(e) => setDraft(e.target.value)} className={`${controlClass} max-w-28 text-center font-bold`} />
        <Button type="submit" busy={save.isPending} disabled={draft === null || value.trim() === setting.value}>
          {t("Save", "حفظ")}
        </Button>
      </form>
    </Panel>
  );
}
