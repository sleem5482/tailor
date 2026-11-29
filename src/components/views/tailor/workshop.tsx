"use client";

import clsx from "clsx";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Check } from "lucide-react";
import { ServiceIcon } from "@/components/brand/icons";
import { useI18n, useToast } from "@/components/providers";
import { Badge, Button, ErrorState, Input, Notice, PageHeader, PageSkeleton, Panel } from "@/components/ui";
import { api } from "@/lib/api";
import { SERVICE_TYPES, serviceLabel, TAILOR_STATUS } from "@/lib/domain";
import { useAction, useTailorProfile } from "@/lib/queries";
import type { TailorProfile, TailorProfileInput } from "@/lib/types";
import { LocationFields } from "../shared/location-fields";

export function Workshop() {
  const { t, locale } = useI18n();
  const profile = useTailorProfile();

  // A customer who hasn't applied may get "forbidden" rather than "not found".
  const forbidden = (profile.error as { status?: number } | null)?.status === 403;
  if (profile.isPending) return <PageSkeleton />;
  if (profile.error && profile.data === undefined && !forbidden) {
    return <ErrorState error={profile.error} retry={() => profile.refetch()} />;
  }

  const current = profile.data ?? null;
  const status = current && TAILOR_STATUS[current.status];

  return (
    <>
      <PageHeader
        title={current ? t("Your workshop", "ورشتك") : t("Apply as a tailor", "قدّم كترزي")}
        description={
          current
            ? t("Customers are matched to you using these details.", "نوصّل لك العملاء بناءً على هذه البيانات.")
            : t("Tell us where you work and what you offer. We review every application.", "أخبرنا أين تعمل وماذا تقدم. نراجع كل طلب.")
        }
        action={status && <Badge tone={status.tone}>{status[locale]}</Badge>}
      />
      <WorkshopForm key={current?.id ?? "new"} profile={current} />
    </>
  );
}

function WorkshopForm({ profile }: { profile: TailorProfile | null }) {
  const { t, locale, href } = useI18n();
  const notify = useToast();
  const router = useRouter();
  const [form, setForm] = useState<TailorProfileInput>(() => ({
    workshop_name: profile?.workshop_name ?? "",
    workshop_address: profile?.workshop_address ?? "",
    area: profile?.area ?? "",
    city: profile?.city ?? "",
    latitude: profile?.latitude ?? null,
    longitude: profile?.longitude ?? null,
    service_radius_km: profile?.service_radius_km ?? 5,
    services: profile?.services ?? [],
  }));
  const [problem, setProblem] = useState("");

  const save = useAction(
    (body: TailorProfileInput) =>
      api(profile ? "tailors/me/profile" : "tailors/apply", { method: profile ? "PUT" : "POST", body }),
    ["tailor-profile", "me"],
    () => {
      notify(profile ? t("Workshop saved", "تم حفظ بيانات الورشة") : t("Application sent", "تم إرسال طلبك"));
      if (!profile) router.push(href("/tailor"));
    },
  );

  return (
    <form
      className="grid max-w-3xl gap-5"
      onSubmit={(event) => {
        event.preventDefault();
        const missing = !form.services.length
          ? t("Choose at least one service.", "اختر خدمة واحدة على الأقل.")
          : form.latitude === null || form.longitude === null
            ? t("Set the workshop location.", "حدد موقع الورشة.")
            : "";
        setProblem(missing);
        if (missing) return;
        save.mutate(form);
      }}
    >
      <Panel className="grid gap-4">
        <Input label={t("Workshop name", "اسم الورشة")} dir="auto" value={form.workshop_name} onChange={(e) => setForm({ ...form, workshop_name: e.target.value })} />
        <Input label={t("Street address", "عنوان الورشة")} dir="auto" value={form.workshop_address} onChange={(e) => setForm({ ...form, workshop_address: e.target.value })} />
        <LocationFields value={form} onChange={(place) => setForm({ ...form, ...place })} />
      </Panel>

      <Panel>
        <fieldset>
          <legend className="mb-3 font-display text-lg font-bold">{t("Services you offer", "الخدمات التي تقدمها")}</legend>
          <div className="grid gap-3 sm:grid-cols-3">
            {SERVICE_TYPES.map((type) => {
              const on = form.services.includes(type);
              return (
                <label
                  key={type}
                  className={clsx(
                    "flex cursor-pointer items-center gap-3 rounded-2xl border-2 p-4 font-semibold has-focus-visible:outline-3 has-focus-visible:outline-tape-deep",
                    on ? "border-primary bg-info-soft" : "border-line",
                  )}
                >
                  <input
                    type="checkbox"
                    className="sr-only"
                    checked={on}
                    onChange={() =>
                      setForm({ ...form, services: on ? form.services.filter((s) => s !== type) : [...form.services, type] })
                    }
                  />
                  <ServiceIcon type={type} className="text-primary" />
                  <span className="flex-1">{serviceLabel(locale, type)}</span>
                  {on && <Check className="size-5 text-primary" aria-hidden />}
                </label>
              );
            })}
          </div>
        </fieldset>

        <label htmlFor="radius" className="mt-6 flex justify-between font-semibold">
          <span>{t("How far you'll travel", "أقصى مسافة تغطيها")}</span>
          <output className="font-display">
            {form.service_radius_km} {t("km", "كم")}
          </output>
        </label>
        <input
          id="radius"
          type="range"
          min={1}
          max={Math.max(25, form.service_radius_km)}
          step={0.5}
          value={form.service_radius_km}
          onChange={(e) => setForm({ ...form, service_radius_km: Number(e.target.value) })}
          className="mt-3 w-full"
        />
        <div className="tape-ticks mt-1 h-4 rounded-sm" aria-hidden />
      </Panel>

      {(problem || save.error) && (
        <Notice tone="bad">
          <span dir="auto">{problem || save.error?.message}</span>
        </Notice>
      )}
      <Button type="submit" size="lg" busy={save.isPending} className="justify-self-start max-sm:justify-self-stretch">
        {profile ? t("Save changes", "حفظ التغييرات") : t("Send application", "إرسال الطلب")}
      </Button>
    </form>
  );
}
