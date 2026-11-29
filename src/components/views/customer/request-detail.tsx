"use client";

import { useState } from "react";
import { Clock, Phone } from "lucide-react";
import { ClaimTag } from "@/components/brand/claim-tag";
import { TapeTrack } from "@/components/brand/tape-track";
import { useI18n, useToast } from "@/components/providers";
import { Avatar, Badge, Button, Dialog, ErrorState, Notice, PageHeader, PageSkeleton, Panel, Rating, Segmented } from "@/components/ui";
import { api } from "@/lib/api";
import { areaLabel } from "@/lib/areas";
import { isClosed, serviceLabel } from "@/lib/domain";
import { days, distance, money, shortId } from "@/lib/format";
import { useAction, useMe, useRequest, useRequestOffers } from "@/lib/queries";
import type { CustomerOffer, ServiceRequest } from "@/lib/types";
import { BackLink, Chat, HandoffVerify, OrderSummary, StatusBadge } from "../shared/request-parts";

export function RequestDetail({ id }: { id: string }) {
  const { t, locale } = useI18n();
  const me = useMe();
  const query = useRequest(id);
  const request = query.data;

  if (query.isPending) return <PageSkeleton />;
  if (!request) return <ErrorState error={query.error!} retry={() => query.refetch()} />;

  const assigned = request.tailor !== null && !["pending", "cancelled", "expired"].includes(request.status);

  return (
    <>
      <BackLink to="/customer">{t("All requests", "كل الطلبات")}</BackLink>
      <PageHeader
        title={serviceLabel(locale, request.service_type)}
        description={<span>{t("Request", "طلب رقم")} <bdi>{shortId(request.id)}</bdi></span>}
        action={<StatusBadge status={request.status} />}
      />

      {request.status === "cancelled" ? (
        <Notice tone="bad">{t("You cancelled this request.", "تم إلغاء هذا الطلب.")}</Notice>
      ) : request.status === "expired" ? (
        <Notice tone="warn">
          {t("No tailor answered in time, even after widening the search. Send a new request to try again.", "لم يرد أي ترزي في الوقت المحدد حتى بعد توسيع البحث. أرسل طلبًا جديدًا للمحاولة مرة أخرى.")}
        </Notice>
      ) : (
        <TapeTrack status={request.status} />
      )}

      <div className="mt-7 grid items-start gap-6 lg:grid-cols-[1.35fr_1fr]">
        <div className="flex min-w-0 flex-col gap-6">
          {request.status === "pending" && <Offers request={request} />}
          {assigned && <TailorCard request={request} />}
          {assigned && <Handoffs request={request} />}
          {assigned && me.data && (
            <Chat requestId={request.id} myId={me.data.id} open={!isClosed(request.status)} otherName={request.tailor!.name} />
          )}
          {isClosed(request.status) && !assigned && <OrderSummary request={request} />}
        </div>
        <div className="flex flex-col gap-4">
          {!(isClosed(request.status) && !assigned) && <OrderSummary request={request} />}
          {["pending", "confirmed"].includes(request.status) && <CancelRequest id={request.id} />}
        </div>
      </div>
    </>
  );
}

type Sort = "price" | "days" | "rating";

function Offers({ request }: { request: ServiceRequest }) {
  const { t, locale } = useI18n();
  const notify = useToast();
  const offers = useRequestOffers(request.id, true);
  const [sort, setSort] = useState<Sort>("price");
  const [picked, setPicked] = useState<CustomerOffer | null>(null);

  const choose = useAction(
    (offerId: string) => api(`requests/${encodeURIComponent(request.id)}/choose-offer`, { method: "POST", body: { offer_id: offerId } }),
    ["request", "requests", "request-offers"],
    () => {
      setPicked(null);
      notify(t("Tailor confirmed", "تم تأكيد الترزي"));
    },
  );

  const open = offers.data?.filter((o) => ["accepted", "chosen"].includes(o.status)) ?? [];
  const value = (o: CustomerOffer) =>
    sort === "price" ? (o.proposed_price ?? Infinity) : sort === "days" ? (o.proposed_days ?? Infinity) : -(o.tailor.rating ?? 0);
  const sorted = [...open].sort((a, b) => value(a) - value(b));

  const lowest = Math.min(...open.map((o) => o.proposed_price ?? Infinity));
  const fastest = Math.min(...open.map((o) => o.proposed_days ?? Infinity));
  const best = Math.max(...open.map((o) => o.tailor.rating ?? 0));

  if (offers.error && !offers.data) return <ErrorState error={offers.error} retry={() => offers.refetch()} />;
  if (open.length === 0) return <Searching request={request} />;

  return (
    <section aria-labelledby="offers-title">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 id="offers-title" className="text-xl">
          {locale === "ar" ? `العروض (${open.length})` : `${open.length} ${open.length === 1 ? "quote" : "quotes"}`}
        </h2>
        {open.length > 1 && (
          <Segmented
            label={t("Sort quotes", "ترتيب العروض")}
            value={sort}
            onChange={setSort}
            options={[
              { value: "price", label: t("Price", "السعر") },
              { value: "days", label: t("Speed", "السرعة") },
              { value: "rating", label: t("Rating", "التقييم") },
            ]}
          />
        )}
      </div>
      <ul className="space-y-4">
        {sorted.map((offer) => (
          <li key={offer.id} className="animate-[rise_0.35s_ease-out] overflow-hidden rounded-[20px] border border-line bg-surface">
            <div className="flex flex-wrap items-start gap-4 p-5">
              <Avatar name={offer.tailor.name} />
              <div className="min-w-0 flex-1">
                <h3 className="text-lg" dir="auto">{offer.tailor.name}</h3>
                <div className="flex flex-wrap items-center gap-x-3">
                  <Rating value={offer.tailor.rating} count={offer.tailor.ratings_count} />
                  <span className="text-sm text-muted">{distance(locale, offer.distance_km)}</span>
                </div>
                {open.length > 1 && (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {offer.proposed_price === lowest && <Badge tone="ok">{t("Lowest price", "أقل سعر")}</Badge>}
                    {offer.proposed_days === fastest && <Badge tone="info">{t("Fastest", "الأسرع")}</Badge>}
                    {offer.tailor.rating === best && best > 0 && <Badge tone="warn">{t("Top rated", "الأعلى تقييمًا")}</Badge>}
                  </div>
                )}
              </div>
              <div className="text-end max-sm:w-full max-sm:text-start">
                <p className="font-display text-2xl font-extrabold">{money(locale, offer.proposed_price)}</p>
                <p className="flex items-center justify-end gap-1.5 text-sm text-muted max-sm:justify-start">
                  <Clock className="size-4" aria-hidden />
                  {days(locale, offer.proposed_days)}
                </p>
              </div>
            </div>
            <div className="border-t-2 border-dashed border-line p-3 text-end">
              <Button onClick={() => setPicked(offer)} className="max-sm:w-full">
                {t("Choose this tailor", "اختر هذا الترزي")}
              </Button>
            </div>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-sm text-muted">{t("More quotes may still arrive.", "قد تصل عروض أخرى.")}</p>

      <Dialog
        open={picked !== null}
        onClose={() => {
          setPicked(null);
          choose.reset();
        }}
        title={t(`Choose ${picked?.tailor.name ?? ""}?`, `اختيار ${picked?.tailor.name ?? ""}؟`)}
      >
        {picked && (
          <>
            <p className="text-muted">
              {t(
                "They will receive your full address. The other quotes will close, and you'll get your pickup and return codes.",
                "سيحصل على عنوانك بالكامل، وستُغلق باقي العروض، وستظهر لك أكواد الاستلام والإرجاع.",
              )}
            </p>
            <dl className="my-5 grid grid-cols-2 gap-3 rounded-2xl bg-surface-2 p-4">
              <div>
                <dt className="text-sm text-muted">{t("Price", "السعر")}</dt>
                <dd className="font-display text-xl font-bold">{money(locale, picked.proposed_price)}</dd>
              </div>
              <div>
                <dt className="text-sm text-muted">{t("Time", "المدة")}</dt>
                <dd className="font-display text-xl font-bold">{days(locale, picked.proposed_days)}</dd>
              </div>
            </dl>
            {choose.error && (
              <div className="mb-4">
                <Notice tone="bad">
                  <span dir="auto">{choose.error.message}</span>
                </Notice>
              </div>
            )}
            <div className="flex justify-end gap-3">
              <Button variant="ghost" onClick={() => setPicked(null)}>
                {t("Back to quotes", "العودة للعروض")}
              </Button>
              <Button
                variant="tape"
                busy={choose.isPending}
                onClick={() => choose.mutate(picked.id)}
              >
                {t("Confirm tailor", "تأكيد الترزي")}
              </Button>
            </div>
          </>
        )}
      </Dialog>
    </section>
  );
}

function Searching({ request }: { request: ServiceRequest }) {
  const { t, locale } = useI18n();
  return (
    <div role="status" className="twill overflow-hidden rounded-[24px] px-6 py-10 text-center text-white">
      <div className="relative mx-auto grid size-44 place-items-center" aria-hidden>
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className="absolute inset-0 animate-[ring_3s_ease-out_infinite] rounded-full border-2 border-dashed border-white/70"
            style={{ animationDelay: `${i}s` }}
          />
        ))}
        <span className="grid size-14 place-items-center rounded-full bg-white">
          <span className="size-6 rounded-full bg-thread" />
        </span>
      </div>
      <h2 className="mt-5 text-xl">
        {t(`Asking tailors near ${request.area || "you"}`, `نسأل الترزية القريبين من ${areaLabel(locale, request.area) || "موقعك"}`)}
      </h2>
      <p className="mx-auto mt-2 max-w-sm text-white/75">
        {request.search_widened
          ? t("Nobody nearby answered, so we're now searching further out.", "لم يرد أحد بالقرب منك، لذلك نبحث الآن في نطاق أوسع.")
          : t("Quotes appear here as they arrive. If nobody answers in time, we widen the search once.", "تظهر العروض هنا فور وصولها. وإن لم يرد أحد في الوقت المحدد نوسّع البحث مرة واحدة.")}
      </p>
    </div>
  );
}

function TailorCard({ request }: { request: ServiceRequest }) {
  const { t, locale } = useI18n();
  const tailor = request.tailor!;
  return (
    <Panel className="flex flex-wrap items-center gap-4">
      <Avatar name={tailor.name} className="size-14!" />
      <div className="min-w-44 flex-1">
        <h2 className="text-lg" dir="auto">{tailor.name}</h2>
        <div className="flex flex-wrap items-center gap-x-3">
          <Rating value={tailor.rating} count={tailor.ratings_count} />
          <span className="text-sm text-muted">{areaLabel(locale, tailor.area)}</span>
          {request.agreed_days !== null && <span className="text-sm text-muted">{days(locale, request.agreed_days)}</span>}
        </div>
      </div>
      {tailor.phone && (
        <a href={`tel:${tailor.phone}`} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-line px-4 font-semibold hover:border-primary">
          <Phone className="size-4" aria-hidden />
          {t("Call", "اتصال")}
        </a>
      )}
    </Panel>
  );
}

/**
 * Shows each handoff code the API gives the customer. If a code isn't shared with
 * them, they get an input to verify the code the tailor shows instead.
 */
function Handoffs({ request }: { request: ServiceRequest }) {
  const { t } = useI18n();
  const pickedUp = request.status !== "confirmed";
  const returned = ["returned", "delivered"].includes(request.status);
  const due = request.status === "confirmed" ? "pickup" : request.status === "ready" ? "return" : null;
  const dueCode = due === "pickup" ? request.pickup_code : due === "return" ? request.return_code : null;
  const hasTags = Boolean(request.pickup_code || request.return_code);

  if (!hasTags && !due) return null;

  return (
    <Panel>
      <h2 className="text-lg">{t("Handoff codes", "أكواد التسليم")}</h2>
      <p className="text-muted">
        {request.status === "delivered"
          ? t("Both handoffs are complete.", "تمت عمليتا التسليم.")
          : t("Give a code only when the pieces change hands.", "لا تعطِ الكود إلا عند تسليم القطع فعليًا.")}
      </p>
      {hasTags && (
        <div className="mt-3 grid max-w-136 grid-cols-[repeat(auto-fit,minmax(13rem,1fr))] justify-items-center gap-5">
          {request.pickup_code && (
            <ClaimTag
              title={t("Pickup code", "كود الاستلام")}
              code={request.pickup_code}
              used={pickedUp}
              hint={t("Read it to your tailor at pickup", "قله للترزي عند تسليم القطع")}
            />
          )}
          {request.return_code && (
            <ClaimTag
              title={t("Return code", "كود الإرجاع")}
              code={request.return_code}
              used={returned}
              quiet={request.status !== "ready"}
              hint={t("Share it once you have your pieces back", "قله بعد استلام قطعك")}
            />
          )}
        </div>
      )}
      {due && !dueCode && (
        <div className="mt-5">
          <HandoffVerify requestId={request.id} stage={due} />
        </div>
      )}
    </Panel>
  );
}

function CancelRequest({ id }: { id: string }) {
  const { t } = useI18n();
  const notify = useToast();
  const [open, setOpen] = useState(false);
  const cancel = useAction(
    () => api(`requests/${encodeURIComponent(id)}/cancel`, { method: "POST" }),
    ["request", "requests"],
    () => {
      setOpen(false);
      notify(t("Request cancelled", "تم إلغاء الطلب"));
    },
  );
  return (
    <>
      <Button variant="danger" onClick={() => setOpen(true)}>
        {t("Cancel request", "إلغاء الطلب")}
      </Button>
      <Dialog open={open} onClose={() => setOpen(false)} title={t("Cancel this request?", "إلغاء هذا الطلب؟")}>
        <p className="text-muted">{t("Open quotes will close. This can't be undone.", "ستُغلق العروض المفتوحة ولا يمكن التراجع.")}</p>
        {cancel.error && (
          <div className="mt-4">
            <Notice tone="bad">
              <span dir="auto">{cancel.error.message}</span>
            </Notice>
          </div>
        )}
        <div className="mt-5 flex justify-end gap-3">
          <Button variant="ghost" onClick={() => setOpen(false)}>
            {t("Keep request", "إبقاء الطلب")}
          </Button>
          <Button
            variant="danger"
            busy={cancel.isPending}
            onClick={() => cancel.mutate(undefined)}
          >
            {t("Cancel request", "إلغاء الطلب")}
          </Button>
        </div>
      </Dialog>
    </>
  );
}
