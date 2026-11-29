"use client";

import { Plus, Shirt } from "lucide-react";
import { useI18n } from "@/components/providers";
import { Empty, ErrorState, LinkButton, PageHeader, PageSkeleton } from "@/components/ui";
import { isClosed } from "@/lib/domain";
import { useMe, useRequests } from "@/lib/queries";
import { RequestCard } from "../shared/request-parts";

export function CustomerHome() {
  const { t, href } = useI18n();
  const me = useMe();
  const requests = useRequests();
  const first = me.data?.full_name.split(" ")[0];

  const newButton = (
    <LinkButton href={href("/customer/new")} variant="tape" size="lg">
      <Plus className="size-5" aria-hidden />
      {t("New request", "طلب جديد")}
    </LinkButton>
  );

  const open = requests.data?.filter((r) => !isClosed(r.status)) ?? [];
  const past = requests.data?.filter((r) => isClosed(r.status)) ?? [];

  return (
    <>
      <PageHeader
        title={first ? t(`Hello, ${first}`, `أهلًا ${first}`) : t("Your requests", "طلباتك")}
        description={t("What needs fixing today?", "محتاج تظبط إيه النهارده؟")}
        action={newButton}
      />
      {requests.isPending && <PageSkeleton />}
      {requests.error && !requests.data && <ErrorState error={requests.error} retry={() => requests.refetch()} />}
      {requests.data?.length === 0 && (
        <Empty icon={<Shirt className="size-6" aria-hidden />} title={t("No requests yet", "لا توجد طلبات بعد")} action={newButton}>
          {t("Send your first request and nearby tailors will reply with their prices.", "أرسل أول طلب وسيرد عليك الترزية القريبين بأسعارهم.")}
        </Empty>
      )}

      {open.length > 0 && (
        <section aria-labelledby="open-title">
          <h2 id="open-title" className="mb-3 text-lg">{t("In progress", "طلبات جارية")}</h2>
          <ul className="grid gap-4 md:grid-cols-2">
            {open.map((request) => (
              <li key={request.id}>
                <RequestCard request={request} to={`/customer/requests/${request.id}`} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {past.length > 0 && (
        <section aria-labelledby="past-title" className="mt-10">
          <h2 id="past-title" className="mb-3 text-lg">{t("Past requests", "طلبات سابقة")}</h2>
          <ul className="grid gap-4 md:grid-cols-2">
            {past.map((request) => (
              <li key={request.id}>
                <RequestCard request={request} to={`/customer/requests/${request.id}`} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
