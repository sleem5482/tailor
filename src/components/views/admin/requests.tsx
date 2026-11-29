"use client";

import { ChevronLeft, ChevronRight, ClipboardList } from "lucide-react";
import { useState } from "react";
import { useI18n } from "@/components/providers";
import { Button, Empty, ErrorState, PageHeader, PageSkeleton } from "@/components/ui";
import { areaLabel } from "@/lib/areas";
import { serviceLabel } from "@/lib/domain";
import { dateTime, money, shortId } from "@/lib/format";
import { useAdminRequests } from "@/lib/queries";
import { StatusBadge, useItemSummary } from "../shared/request-parts";

const PAGE = 20;

export function AdminRequests() {
  const { t, locale } = useI18n();
  const [offset, setOffset] = useState(0);
  const requests = useAdminRequests(offset, PAGE);
  const summary = useItemSummary();

  const columns = [
    t("Request", "الطلب"),
    t("Status", "الحالة"),
    t("Area", "المنطقة"),
    t("Tailor", "الترزي"),
    t("Price", "السعر"),
    t("Created", "التاريخ"),
  ];

  return (
    <>
      <PageHeader title={t("All requests", "كل الطلبات")} />
      {requests.isPending && <PageSkeleton />}
      {requests.error && !requests.data && <ErrorState error={requests.error} retry={() => requests.refetch()} />}
      {requests.data?.length === 0 && (
        <Empty
          icon={<ClipboardList className="size-6" aria-hidden />}
          title={offset ? t("No more requests", "لا توجد طلبات أخرى") : t("No requests yet", "لا توجد طلبات بعد")}
        />
      )}
      {!!requests.data?.length && (
        <div className="md:overflow-x-auto md:rounded-[20px] md:border md:border-line md:bg-surface">
          <table className="w-full text-start text-sm max-md:block">
            <thead className="max-md:sr-only">
              <tr className="border-b border-line bg-surface-2">
                {columns.map((column) => (
                  <th key={column} scope="col" className="px-4 py-3 text-start font-semibold">
                    {column}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="max-md:block max-md:space-y-3">
              {requests.data.map((r) => {
                const cells = [
                  <div key="request">
                    <span className="block font-semibold">{serviceLabel(locale, r.service_type)}</span>
                    <span className="block text-muted">{summary(r.items)}</span>
                    <bdi className="text-xs text-muted">{shortId(r.id)}</bdi>
                  </div>,
                  <StatusBadge key="status" status={r.status} />,
                  areaLabel(locale, r.area),
                  r.tailor?.name || t("None yet", "لم يحدد"),
                  r.agreed_price === null ? t("Not agreed", "لم يتفق") : money(locale, r.agreed_price),
                  dateTime(locale, r.created_at),
                ];
                return (
                  <tr
                    key={r.id}
                    className="border-b border-line md:last:border-0 max-md:block max-md:rounded-2xl max-md:border max-md:bg-surface max-md:p-4"
                  >
                    {cells.map((cell, index) => (
                      <td
                        key={columns[index]}
                        data-label={columns[index]}
                        className="px-4 py-3 align-top max-md:flex max-md:justify-between max-md:gap-4 max-md:px-0 max-md:py-1.5 max-md:text-end max-md:first:block max-md:first:text-start max-md:not-first:before:text-muted max-md:not-first:before:content-[attr(data-label)]"
                      >
                        {cell}
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {(offset > 0 || (requests.data?.length ?? 0) === PAGE) && (
        <nav className="mt-5 flex justify-between" aria-label={t("Pages", "الصفحات")}>
          <Button variant="outline" disabled={offset === 0} onClick={() => setOffset(Math.max(0, offset - PAGE))}>
            <ChevronLeft className="size-4 rtl:rotate-180" aria-hidden />
            {t("Newer", "الأحدث")}
          </Button>
          <Button variant="outline" disabled={(requests.data?.length ?? 0) < PAGE} onClick={() => setOffset(offset + PAGE)}>
            {t("Older", "الأقدم")}
            <ChevronRight className="size-4 rtl:rotate-180" aria-hidden />
          </Button>
        </nav>
      )}
    </>
  );
}
