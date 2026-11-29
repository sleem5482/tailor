"use client";

import { Navigation, Phone } from "lucide-react";
import { useState } from "react";
import { TapeTrack } from "@/components/brand/tape-track";
import { useI18n, useToast } from "@/components/providers";
import { Avatar, Button, buttonClass, controlClass, ErrorState, Field, Notice, PageHeader, PageSkeleton, Panel } from "@/components/ui";
import { api } from "@/lib/api";
import { isClosed, serviceLabel } from "@/lib/domain";
import { shortId } from "@/lib/format";
import { useAction, useMe, useRequest } from "@/lib/queries";
import type { ServiceRequest } from "@/lib/types";
import { BackLink, Chat, HandoffVerify, OrderSummary, StatusBadge } from "../shared/request-parts";

export function JobDetail({ id }: { id: string }) {
  const { t, locale } = useI18n();
  const me = useMe();
  const query = useRequest(id);
  const request = query.data;

  if (query.isPending) return <PageSkeleton />;
  if (!request) return <ErrorState error={query.error!} retry={() => query.refetch()} />;

  const customerName = request.customer?.name || t("the customer", "العميل");

  return (
    <>
      <BackLink to="/tailor/jobs">{t("All jobs", "كل الشغل")}</BackLink>
      <PageHeader
        title={serviceLabel(locale, request.service_type)}
        description={<span>{t("Request", "طلب رقم")} <bdi>{shortId(request.id)}</bdi></span>}
        action={<StatusBadge status={request.status} />}
      />
      {request.status !== "cancelled" && <TapeTrack status={request.status} />}

      <div className="mt-7 grid items-start gap-6 lg:grid-cols-[1.35fr_1fr]">
        <div className="flex min-w-0 flex-col gap-6">
          <NextStep request={request} />
          {request.customer && <Customer request={request} />}
          {me.data && <Chat requestId={request.id} myId={me.data.id} open={!isClosed(request.status)} otherName={customerName} />}
        </div>
        <OrderSummary request={request} />
      </div>
    </>
  );
}

/** The one thing the tailor has to do now. */
function NextStep({ request }: { request: ServiceRequest }) {
  const { t } = useI18n();
  const { status, id } = request;

  if (status === "confirmed" || status === "ready") {
    const pickup = status === "confirmed";
    return (
      <Panel className="border-2 border-tape!">
        <h2 className="text-lg">{pickup ? t("Collect the pieces", "استلم القطع") : t("Return the pieces", "سلّم القطع")}</h2>
        <p className="mb-4 mt-1 text-muted">
          {pickup
            ? t("Count the pieces, then enter the pickup code the customer gives you.", "عد القطع ثم أدخل كود الاستلام من العميل.")
            : t("Once the customer has their pieces, enter the return code they give you.", "بعد استلام العميل لقطعه أدخل كود الإرجاع منه.")}
        </p>
        {/* If the API gives the code to the tailor instead, show it for the customer to enter. */}
        {(pickup ? request.pickup_code : request.return_code) ? (
          <p dir="ltr" className="font-display text-4xl font-extrabold tracking-[0.2em]">
            {pickup ? request.pickup_code : request.return_code}
          </p>
        ) : (
          <HandoffVerify key={status} requestId={id} stage={pickup ? "pickup" : "return"} />
        )}
      </Panel>
    );
  }
  if (status === "picked_up") return <Progress key={status} requestId={id} next="in_progress" />;
  if (status === "in_progress") return <Progress key={status} requestId={id} next="ready" />;

  return (
    <Notice tone={status === "cancelled" ? "bad" : "ok"}>
      {status === "cancelled"
        ? t("The customer cancelled this job.", "ألغى العميل هذا الطلب.")
        : t("This job is complete.", "انتهى هذا الشغل.")}
    </Notice>
  );
}

function Progress({ requestId, next }: { requestId: string; next: "in_progress" | "ready" }) {
  const { t } = useI18n();
  const notify = useToast();
  const [note, setNote] = useState("");
  const update = useAction(
    () =>
      api(`requests/${encodeURIComponent(requestId)}/status`, {
        method: "POST",
        body: { status: next, note: note.trim() || undefined },
      }),
    ["request", "requests"],
    () => notify(next === "in_progress" ? t("Work started", "بدأ الشغل") : t("Marked as ready", "تم تحديده كجاهز")),
  );
  const starting = next === "in_progress";

  return (
    <Panel className="border-2 border-tape!">
      <form
        className="flex flex-col gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          update.mutate(undefined);
        }}
      >
        <div>
          <h2 className="text-lg">{starting ? t("Start the work", "ابدأ الشغل") : t("Finish the work", "أنهِ الشغل")}</h2>
          <p className="text-muted">{t("The customer sees the new status right away.", "العميل يرى الحالة الجديدة فورًا.")}</p>
        </div>
        <Field label={t("Note", "ملاحظة")} optional>
          {(id) => <input id={id} dir="auto" maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} className={controlClass} />}
        </Field>
        {update.error && (
          <Notice tone="bad">
            <span dir="auto">{update.error.message}</span>
          </Notice>
        )}
        <Button type="submit" size="lg" variant="tape" busy={update.isPending}>
          {starting ? t("Start work", "بدء الشغل") : t("Mark as ready", "الشغل جاهز")}
        </Button>
      </form>
    </Panel>
  );
}

function Customer({ request }: { request: ServiceRequest }) {
  const { t } = useI18n();
  const { customer, address } = request;
  if (!customer) return null;
  const hasPoint = address?.latitude != null && address.longitude != null;
  return (
    <Panel className="flex flex-wrap items-center gap-4">
      <Avatar name={customer.name || customer.phone} />
      <div className="min-w-40 flex-1">
        <h2 className="text-lg" dir="auto">{customer.name || t("Customer", "العميل")}</h2>
        <p className="text-muted">
          <bdi dir="ltr">{customer.phone}</bdi>
        </p>
      </div>
      <div className="flex gap-2">
        {customer.phone && (
          <a href={`tel:${customer.phone}`} className={buttonClass("outline")}>
            <Phone className="size-4" aria-hidden />
            {t("Call", "اتصال")}
          </a>
        )}
        {hasPoint && !isClosed(request.status) && (
          <a
            href={`https://www.google.com/maps/dir/?api=1&destination=${address.latitude},${address.longitude}`}
            target="_blank"
            rel="noreferrer"
            className={buttonClass("outline")}
          >
            <Navigation className="size-4" aria-hidden />
            {t("Directions", "الاتجاهات")}
          </a>
        )}
      </div>
    </Panel>
  );
}
