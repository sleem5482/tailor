"use client";

import { Users } from "lucide-react";
import { useState } from "react";
import { useI18n, useToast } from "@/components/providers";
import { Avatar, Badge, Button, Dialog, Empty, ErrorState, PageHeader, PageSkeleton, Panel, Rating, Segmented } from "@/components/ui";
import { api } from "@/lib/api";
import { areaLabel } from "@/lib/areas";
import { serviceLabel, TAILOR_STATUS } from "@/lib/domain";
import { useAction, useAdminTailors } from "@/lib/queries";
import type { TailorProfile, TailorStatus } from "@/lib/types";

export function TailorRow({ tailor }: { tailor: TailorProfile }) {
  const { t, locale } = useI18n();
  const notify = useToast();
  const [confirming, setConfirming] = useState(false);
  const change = useAction(
    (action: "approve" | "suspend") => api(`admin/tailors/${encodeURIComponent(tailor.id)}/${action}`, { method: "POST" }),
    ["admin-tailors"],
    (action) => {
      setConfirming(false);
      notify(action === "approve" ? t(`${name} approved`, `تم اعتماد ${name}`) : t(`${name} suspended`, `تم إيقاف ${name}`));
    },
  );
  const status = TAILOR_STATUS[tailor.status];
  const name = tailor.workshop_name || tailor.full_name || tailor.phone;

  const run = (action: "approve" | "suspend") =>
    change.mutate(action, { onError: (e) => notify(e.message, "bad") });

  return (
    <div className="flex flex-wrap items-start gap-4">
      <Avatar name={name} />
      <div className="min-w-48 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="text-base" dir="auto">{name}</h3>
          <Badge tone={status?.tone}>{status?.[locale] ?? tailor.status}</Badge>
        </div>
        <p className="text-sm text-muted">
          {tailor.full_name && <span className="me-3">{tailor.full_name}</span>}
          {tailor.phone && <bdi dir="ltr">{tailor.phone}</bdi>}
        </p>
        <p className="text-sm text-muted" dir="auto">
          {[tailor.workshop_address, areaLabel(locale, tailor.area)].filter(Boolean).join(t(", ", "، "))}
        </p>
        <p className="mt-1 flex flex-wrap items-center gap-x-3 text-sm">
          <span>{tailor.services.map((s) => serviceLabel(locale, s)).join(t(", ", "، "))}</span>
          <Rating value={tailor.rating} count={tailor.ratings_count} />
        </p>
      </div>
      <div className="flex gap-2">
        {tailor.status !== "approved" && (
          <Button size="sm" busy={change.isPending && change.variables === "approve"} onClick={() => run("approve")}>
            {tailor.status === "suspended" ? t("Reinstate", "إعادة التفعيل") : t("Approve", "اعتماد")}
          </Button>
        )}
        {tailor.status !== "suspended" && (
          <Button size="sm" variant="danger" onClick={() => setConfirming(true)}>
            {t("Suspend", "إيقاف")}
          </Button>
        )}
      </div>

      <Dialog open={confirming} onClose={() => setConfirming(false)} title={t(`Suspend ${name}?`, `إيقاف ${name}؟`)}>
        <p className="text-muted">{t("They will stop receiving requests until you reinstate them.", "لن يستقبل طلبات حتى تعيد تفعيله.")}</p>
        <div className="mt-5 flex justify-end gap-3">
          <Button variant="ghost" onClick={() => setConfirming(false)}>
            {t("Keep active", "إبقاؤه")}
          </Button>
          <Button variant="danger" busy={change.isPending} onClick={() => run("suspend")}>
            {t("Suspend tailor", "إيقاف الترزي")}
          </Button>
        </div>
      </Dialog>
    </div>
  );
}

type Filter = TailorStatus | "all";

export function AdminTailors() {
  const { t, locale } = useI18n();
  const tailors = useAdminTailors();
  const [filter, setFilter] = useState<Filter>("all");

  const shown = tailors.data?.filter((x) => filter === "all" || x.status === filter) ?? [];
  const count = (key: Filter) => tailors.data?.filter((x) => key === "all" || x.status === key).length;

  return (
    <>
      <PageHeader title={t("Tailors", "الترزية")} description={t("Review applications and manage access.", "راجع طلبات الانضمام وأدر الصلاحيات.")} />
      <div className="mb-5 max-w-2xl">
        <Segmented
          label={t("Filter by status", "تصفية حسب الحالة")}
          value={filter}
          onChange={setFilter}
          options={(["all", "pending", "approved", "suspended"] as Filter[]).map((value) => ({
            value,
            count: count(value),
            label:
              value === "all"
                ? t("All", "الكل")
                : value === "pending"
                  ? t("Waiting", "في الانتظار")
                  : TAILOR_STATUS[value][locale],
          }))}
        />
      </div>
      {tailors.isPending && <PageSkeleton />}
      {tailors.error && !tailors.data && <ErrorState error={tailors.error} retry={() => tailors.refetch()} />}
      {tailors.data && shown.length === 0 && (
        <Empty icon={<Users className="size-6" aria-hidden />} title={t("No tailors in this list", "لا يوجد ترزية في هذه القائمة")} />
      )}
      <ul className="space-y-3">
        {shown.map((tailor) => (
          <li key={tailor.id}>
            <Panel>
              <TailorRow tailor={tailor} />
            </Panel>
          </li>
        ))}
      </ul>
    </>
  );
}
