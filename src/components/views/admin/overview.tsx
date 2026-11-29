"use client";

import Link from "next/link";
import { useI18n } from "@/components/providers";
import { ErrorState, PageHeader, PageSkeleton, Panel } from "@/components/ui";
import { isClosed, REQUEST_STATUS } from "@/lib/domain";
import { useAdminRequests, useAdminTailors } from "@/lib/queries";
import type { RequestStatus } from "@/lib/types";
import { TailorRow } from "./tailors";

const SAMPLE = 100;

export function Overview() {
  const { t, locale, href } = useI18n();
  const tailors = useAdminTailors();
  const requests = useAdminRequests(0, SAMPLE);

  if (tailors.isPending || requests.isPending) return <PageSkeleton />;
  if (!tailors.data || !requests.data) {
    return (
      <ErrorState
        error={(tailors.error ?? requests.error)!}
        retry={() => {
          tailors.refetch();
          requests.refetch();
        }}
      />
    );
  }

  const waiting = tailors.data.filter((x) => x.status === "pending");
  const stats = [
    { label: t("Applications to review", "طلبات تنتظر المراجعة"), value: waiting.length, to: "/admin/tailors", flag: waiting.length > 0 },
    {
      label: t("Tailors available now", "ترزية متاحون الآن"),
      value: tailors.data.filter((x) => x.status === "approved" && x.is_available).length,
      to: "/admin/tailors",
    },
    { label: t("Open requests", "طلبات مفتوحة"), value: requests.data.filter((r) => !isClosed(r.status)).length, to: "/admin/requests" },
    { label: t("Delivered", "تم تسليمها"), value: requests.data.filter((r) => r.status === "delivered").length, to: "/admin/requests" },
  ];

  const byStatus = (Object.keys(REQUEST_STATUS) as RequestStatus[]).map((status) => ({
    status,
    label: REQUEST_STATUS[status][locale],
    count: requests.data.filter((r) => r.status === status).length,
  }));
  const max = Math.max(1, ...byStatus.map((s) => s.count));

  return (
    <>
      <PageHeader
        title={t("Overview", "نظرة عامة")}
        description={t(`Request figures cover the latest ${SAMPLE} requests.`, `أرقام الطلبات تخص آخر ${SAMPLE} طلب.`)}
      />
      <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((stat) => (
          <li key={stat.label}>
            <Link
              href={href(stat.to)}
              className={`flex h-full flex-col justify-between gap-3 rounded-[20px] p-5 ${
                stat.flag ? "tape-ticks pt-6 text-tape-ink" : "border border-line bg-surface hover:border-primary"
              }`}
            >
              <span className={stat.flag ? "font-semibold" : "text-muted"}>{stat.label}</span>
              <span className="font-display text-4xl font-extrabold">{stat.value}</span>
            </Link>
          </li>
        ))}
      </ul>

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-2">
        <Panel>
          <h2 className="mb-4 text-lg">{t("Requests by status", "الطلبات حسب الحالة")}</h2>
          <table className="w-full text-sm">
            <caption className="sr-only">{t("Number of requests in each status", "عدد الطلبات في كل حالة")}</caption>
            <thead className="sr-only">
              <tr>
                <th>{t("Status", "الحالة")}</th>
                <th>{t("Requests", "الطلبات")}</th>
              </tr>
            </thead>
            <tbody>
              {byStatus.map((row) => (
                <tr key={row.status} className="group" title={`${row.label}: ${row.count}`}>
                  <th scope="row" className="w-px whitespace-nowrap py-1.5 pe-3 text-start font-medium text-muted group-hover:text-ink">
                    {row.label}
                  </th>
                  <td className="py-1.5">
                    <span className="flex items-center gap-2 border-s border-line">
                      {row.count > 0 && (
                        <span
                          className="h-4 rounded-e bg-[#4a5fd0] group-hover:brightness-115 dark:bg-[#7f92f2]"
                          style={{ width: `calc((100% - 2.5rem) * ${row.count / max})` }}
                        />
                      )}
                      <span className="font-semibold tabular-nums not-[:first-child]:ms-0 first:ms-2">{row.count}</span>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>

        <Panel>
          <h2 className="mb-4 text-lg">{t("Waiting for approval", "في انتظار الموافقة")}</h2>
          {waiting.length === 0 ? (
            <p className="text-muted">{t("No applications are waiting.", "لا توجد طلبات في الانتظار.")}</p>
          ) : (
            <ul className="divide-y divide-line">
              {waiting.slice(0, 5).map((tailor) => (
                <li key={tailor.id} className="py-4 first:pt-0 last:pb-0">
                  <TailorRow tailor={tailor} />
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </>
  );
}
