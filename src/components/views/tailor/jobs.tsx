"use client";

import { Scissors } from "lucide-react";
import { useState } from "react";
import { useI18n } from "@/components/providers";
import { Empty, ErrorState, PageHeader, PageSkeleton, Segmented } from "@/components/ui";
import { isClosed } from "@/lib/domain";
import { useRequests } from "@/lib/queries";
import { RequestCard } from "../shared/request-parts";

export function Jobs() {
  const { t } = useI18n();
  const requests = useRequests();
  const [tab, setTab] = useState<"active" | "done">("active");

  const active = requests.data?.filter((r) => !isClosed(r.status)) ?? [];
  const done = requests.data?.filter((r) => isClosed(r.status)) ?? [];
  const shown = tab === "active" ? active : done;

  return (
    <>
      <PageHeader title={t("Jobs", "الشغل")} description={t("Work customers gave to you.", "الشغل الذي اختارك له العملاء.")} />
      <div className="mb-5 max-w-xs">
        <Segmented
          label={t("Job status", "حالة الشغل")}
          value={tab}
          onChange={setTab}
          options={[
            { value: "active", label: t("Active", "جاري"), count: requests.data && active.length },
            { value: "done", label: t("Finished", "منتهي"), count: requests.data && done.length },
          ]}
        />
      </div>
      {requests.isPending && <PageSkeleton />}
      {requests.error && !requests.data && <ErrorState error={requests.error} retry={() => requests.refetch()} />}
      {requests.data && shown.length === 0 && (
        <Empty
          icon={<Scissors className="size-6" aria-hidden />}
          title={tab === "active" ? t("No active jobs", "لا يوجد شغل حالي") : t("No finished jobs yet", "لا يوجد شغل منتهي")}
        >
          {t("Jobs appear when a customer chooses your quote.", "يظهر الشغل هنا عندما يختار العميل عرضك.")}
        </Empty>
      )}
      <ul className="grid gap-4 md:grid-cols-2">
        {shown.map((request) => (
          <li key={request.id}>
            <RequestCard request={request} to={`/tailor/jobs/${request.id}`} />
          </li>
        ))}
      </ul>
    </>
  );
}
