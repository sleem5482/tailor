"use client";

import clsx from "clsx";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { EyeOff } from "lucide-react";
import { useI18n, useToast } from "@/components/providers";
import { Badge, Button, controlClass, Dialog, ErrorState, Field, LinkButton, Notice, PageHeader, PageSkeleton, Panel } from "@/components/ui";
import { api } from "@/lib/api";
import { areaLabel } from "@/lib/areas";
import { OFFER_STATUS, serviceLabel } from "@/lib/domain";
import { days, distance, money } from "@/lib/format";
import { useAction, useOffer, usePrices } from "@/lib/queries";
import type { Price, TailorOffer } from "@/lib/types";
import { BackLink, ItemList, PhotoStrip } from "../shared/request-parts";
import { Countdown } from "./home";

const DAY_CHOICES = [1, 2, 3, 5, 7];

/** Adds up the tailor's own price list. `complete` is false if any piece has no price. */
function estimate(offer: TailorOffer, prices: Price[]) {
  let total = 0;
  let complete = offer.items.length > 0;
  for (const item of offer.items) {
    const match = prices.find(
      (p) => p.service_type === offer.service_type && p.item_type.toLowerCase() === item.item_type.toLowerCase(),
    );
    if (match) total += match.price * item.quantity;
    else complete = false;
  }
  return { total, complete };
}

export function OfferDetail({ id }: { id: string }) {
  const { t, locale, href } = useI18n();
  const query = useOffer(id);
  const offer = query.data;

  if (query.isPending) return <PageSkeleton />;
  if (!offer) return <ErrorState error={query.error!} retry={() => query.refetch()} />;
  const status = OFFER_STATUS[offer.status];

  return (
    <>
      <BackLink to="/tailor">{t("All offers", "كل العروض")}</BackLink>
      <PageHeader
        title={serviceLabel(locale, offer.service_type)}
        description={`${areaLabel(locale, offer.area)}${t(", ", "، ")}${distance(locale, offer.distance_km)}`}
        action={
          offer.status === "pending" && offer.expires_at ? (
            <Countdown until={offer.expires_at} />
          ) : (
            <Badge tone={status?.tone}>{status?.[locale] ?? offer.status}</Badge>
          )
        }
      />

      <div className="grid items-start gap-6 lg:grid-cols-[1.2fr_1fr]">
        <Panel>
          <h2 className="mb-4 text-lg">{t("What the customer needs", "طلب العميل")}</h2>
          <ItemList items={offer.items} />
          {offer.notes && (
            <p className="mt-4 rounded-xl bg-surface-2 p-3" dir="auto">
              {offer.notes}
            </p>
          )}
          {offer.photo_keys.length > 0 && (
            <div className="mt-4">
              <PhotoStrip keys={offer.photo_keys} />
            </div>
          )}
          <p className="mt-5 flex items-start gap-2 text-sm text-muted">
            <EyeOff className="mt-0.5 size-4 shrink-0" aria-hidden />
            {t("You'll see the name and full address only if the customer chooses you.", "يظهر لك الاسم والعنوان الكامل فقط إذا اختارك العميل.")}
          </p>
        </Panel>

        {offer.status === "pending" ? (
          <QuoteForm offer={offer} />
        ) : (
          <Panel>
            <h2 className="text-lg">{t("Your quote", "عرضك")}</h2>
            {offer.proposed_price !== null ? (
              <p className="mt-3">
                <span className="block font-display text-3xl font-extrabold">{money(locale, offer.proposed_price)}</span>
                <span className="text-muted">{days(locale, offer.proposed_days)}</span>
              </p>
            ) : (
              <p className="mt-2 text-muted">{t("No quote was sent.", "لم يتم إرسال عرض.")}</p>
            )}
            {offer.status === "accepted" && (
              <p className="mt-4 text-muted">{t("The customer is comparing quotes. You'll see the result here.", "العميل يقارن العروض. ستظهر النتيجة هنا.")}</p>
            )}
            {offer.status === "chosen" && (
              <LinkButton href={href(`/tailor/jobs/${offer.request_id}`)} className="mt-5 w-full">
                {t("Open the job", "افتح الشغل")}
              </LinkButton>
            )}
          </Panel>
        )}
      </div>
    </>
  );
}

function QuoteForm({ offer }: { offer: TailorOffer }) {
  const { t, locale, href } = useI18n();
  const notify = useToast();
  const router = useRouter();
  const prices = usePrices();
  const [price, setPrice] = useState("");
  const [time, setTime] = useState(2);
  const [declining, setDeclining] = useState(false);
  const [reason, setReason] = useState("");
  const path = `offers/${encodeURIComponent(offer.id)}`;
  const keys = ["offer", "tailor-offers"];

  const accept = useAction(
    () => api(`${path}/accept`, { method: "POST", body: { proposed_price: Number(price), proposed_days: time } }),
    keys,
    () => notify(t("Quote sent", "تم إرسال العرض")),
  );
  const decline = useAction(
    () => api(`${path}/decline`, { method: "POST", body: { reason: reason.trim() || undefined } }),
    keys,
    () => {
      setDeclining(false);
      notify(t("Request declined", "تم رفض الطلب"));
      router.push(href("/tailor"));
    },
  );

  const suggested = estimate(offer, prices.data ?? []);

  return (
    <Panel className="border-2 border-tape!">
      <form
        className="flex flex-col gap-5"
        onSubmit={(event) => {
          event.preventDefault();
          accept.mutate(undefined);
        }}
      >
        <h2 className="text-lg">{t("Your quote", "عرضك")}</h2>

        <Field label={t("Total price in EGP", "السعر الإجمالي بالجنيه")}>
          {(id) => (
            <input
              id={id}
              type="number"
              inputMode="decimal"
              min={1}
              step="any"
              required
              dir="ltr"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              className={clsx(controlClass, "h-14 text-center font-display text-3xl! font-extrabold")}
            />
          )}
        </Field>
        {suggested.complete && (
          <div className="-mt-2 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-info-soft px-3 py-2 text-sm">
            <span>
              {t("Your price list adds up to", "حسب قائمة أسعارك")} <strong>{money(locale, suggested.total)}</strong>
            </span>
            <Button variant="outline" size="sm" onClick={() => setPrice(String(suggested.total))}>
              {t("Use this", "استخدمه")}
            </Button>
          </div>
        )}

        <fieldset>
          <legend className="mb-2 text-sm font-semibold">{t("Ready in", "جاهز خلال")}</legend>
          <div className="grid grid-cols-5 gap-2">
            {DAY_CHOICES.map((choice) => (
              <button
                key={choice}
                type="button"
                aria-pressed={time === choice}
                onClick={() => setTime(choice)}
                className={clsx(
                  "min-h-12 rounded-xl border-2 font-display font-bold",
                  time === choice ? "border-primary bg-info-soft text-primary" : "border-line",
                )}
              >
                {choice}
              </button>
            ))}
          </div>
          <p className="mt-2 text-sm text-muted">{days(locale, time)}</p>
        </fieldset>

        {accept.error && (
          <Notice tone="bad">
            <span dir="auto">{accept.error.message}</span>
          </Notice>
        )}
        <Button type="submit" variant="tape" size="lg" busy={accept.isPending}>
          {t("Send quote", "إرسال العرض")}
        </Button>
        <Button variant="ghost" onClick={() => setDeclining(true)}>
          {t("Decline this request", "رفض الطلب")}
        </Button>
      </form>

      <Dialog open={declining} onClose={() => setDeclining(false)} title={t("Decline this request?", "رفض هذا الطلب؟")}>
        <Field label={t("Reason", "السبب")} optional>
          {(id) => (
            <input id={id} dir="auto" value={reason} onChange={(e) => setReason(e.target.value)} placeholder={t("e.g. Fully booked this week", "مثال: مشغول هذا الأسبوع")} className={controlClass} />
          )}
        </Field>
        {decline.error && (
          <div className="mt-4">
            <Notice tone="bad">
              <span dir="auto">{decline.error.message}</span>
            </Notice>
          </div>
        )}
        <div className="mt-5 flex justify-end gap-3">
          <Button variant="ghost" onClick={() => setDeclining(false)}>
            {t("Keep it", "إبقاؤه")}
          </Button>
          <Button
            variant="danger"
            busy={decline.isPending}
            onClick={() => decline.mutate(undefined)}
          >
            {t("Decline request", "رفض الطلب")}
          </Button>
        </div>
      </Dialog>
    </Panel>
  );
}
