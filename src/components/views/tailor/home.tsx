"use client";

import clsx from "clsx";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Hourglass, Inbox, Store } from "lucide-react";
import { useI18n, useToast } from "@/components/providers";
import { Badge, Empty, ErrorState, LinkButton, Notice, PageHeader, PageSkeleton, Segmented, Switch } from "@/components/ui";
import { api } from "@/lib/api";
import { areaLabel } from "@/lib/areas";
import { OFFER_STATUS, serviceLabel } from "@/lib/domain";
import { days, distance, money, parseDate } from "@/lib/format";
import { useAction, useTailorOffers, useTailorProfile } from "@/lib/queries";
import type { TailorOffer, TailorProfile } from "@/lib/types";
import { ServiceMark, useItemSummary } from "../shared/request-parts";

/** Time left to answer, updating every few seconds. */
export function Countdown({ until }: { until: string }) {
  const { t, locale } = useI18n();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 5_000);
    return () => clearInterval(timer);
  }, []);

  const end = parseDate(until);
  if (!end) return null;
  const minutes = Math.ceil((end.getTime() - now) / 60_000);
  const text =
    minutes <= 0
      ? t("Time is up", "انتهى الوقت")
      : locale === "ar"
        ? `متبقي ${minutes} دقيقة`
        : `${minutes} min left`;
  return (
    <span className={clsx("inline-flex items-center gap-1.5 text-sm font-semibold", minutes <= 5 ? "text-thread" : "text-warn")}>
      <Hourglass className="size-4" aria-hidden />
      {text}
    </span>
  );
}

type Tab = "new" | "quoted" | "past";

const inTab: Record<Tab, (offer: TailorOffer) => boolean> = {
  new: (o) => o.status === "pending",
  quoted: (o) => o.status === "accepted",
  past: (o) => !["pending", "accepted"].includes(o.status),
};

export function TailorHome() {
  const { t, href } = useI18n();
  const profile = useTailorProfile();
  const offers = useTailorOffers();
  const [tab, setTab] = useState<Tab>("new");

  if (profile.isPending) return <PageSkeleton />;
  if (profile.error && profile.data === undefined) {
    return <ErrorState error={profile.error} retry={() => profile.refetch()} />;
  }
  if (!profile.data) {
    return (
      <Empty
        icon={<Store className="size-6" aria-hidden />}
        title={t("Set up your workshop", "جهّز بيانات ورشتك")}
        action={<LinkButton href={href("/tailor/workshop")}>{t("Apply as a tailor", "قدّم كترزي")}</LinkButton>}
      >
        {t("Tell us where you work and what you offer. You can receive requests once you're approved.", "أخبرنا أين تعمل وماذا تقدم. تستقبل الطلبات بعد الموافقة.")}
      </Empty>
    );
  }

  const shown = offers.data?.filter(inTab[tab]) ?? [];
  const count = (key: Tab) => offers.data?.filter(inTab[key]).length;

  const empty: Record<Tab, [string, string]> = {
    new: [
      t("No new requests", "لا توجد طلبات جديدة"),
      profile.data.is_available
        ? t("New requests near your workshop appear here on their own.", "الطلبات الجديدة قرب ورشتك تظهر هنا تلقائيًا.")
        : t("Turn on receiving to get requests.", "فعّل استقبال الطلبات لتصلك."),
    ],
    quoted: [t("No quotes waiting", "لا توجد عروض معلقة"), t("Quotes you send stay here until the customer decides.", "عروضك تبقى هنا حتى يقرر العميل.")],
    past: [t("Nothing here yet", "لا يوجد شيء بعد"), t("Finished and closed offers collect here.", "العروض المنتهية تظهر هنا.")],
  };

  return (
    <>
      <PageHeader title={<span dir="auto">{profile.data.workshop_name}</span>} />
      <Availability profile={profile.data} />

      <div className="mb-5 mt-8 max-w-md">
        <Segmented
          label={t("Offer status", "حالة العروض")}
          value={tab}
          onChange={setTab}
          options={[
            { value: "new", label: t("New", "جديدة"), count: count("new") },
            { value: "quoted", label: t("Quoted", "تم التسعير"), count: count("quoted") },
            { value: "past", label: t("Past", "سابقة"), count: count("past") },
          ]}
        />
      </div>

      {offers.isPending && <PageSkeleton />}
      {offers.error && !offers.data && <ErrorState error={offers.error} retry={() => offers.refetch()} />}
      {offers.data && shown.length === 0 && (
        <Empty icon={<Inbox className="size-6" aria-hidden />} title={empty[tab][0]}>
          {empty[tab][1]}
        </Empty>
      )}
      <ul className="grid gap-4 md:grid-cols-2">
        {shown.map((offer) => (
          <li key={offer.id}>
            <OfferCard offer={offer} />
          </li>
        ))}
      </ul>
    </>
  );
}

function Availability({ profile }: { profile: TailorProfile }) {
  const { t } = useI18n();
  const notify = useToast();
  const change = useAction(
    (value: boolean) => api("tailors/me/availability", { method: "PUT", body: { is_available: value } }),
    ["tailor-profile"],
  );

  if (profile.status !== "approved") {
    return (
      <Notice tone={profile.status === "suspended" ? "bad" : "warn"}>
        {profile.status === "suspended"
          ? t("Your workshop is suspended, so you won't receive requests. Contact support.", "ورشتك موقوفة ولن تستقبل طلبات. تواصل مع الدعم.")
          : t("Your application is being reviewed. You'll receive requests once it's approved.", "طلبك قيد المراجعة. ستستقبل الطلبات بعد الموافقة.")}
      </Notice>
    );
  }

  const on = change.isPending ? change.variables : profile.is_available;
  return (
    <div className={clsx("flex items-center justify-between gap-4 rounded-[20px] p-5", on ? "twill text-white" : "border border-line bg-surface")}>
      <div>
        <h2 className="text-lg">{on ? t("You're receiving requests", "أنت تستقبل الطلبات") : t("You're not receiving requests", "استقبال الطلبات متوقف")}</h2>
        <p className={on ? "text-white/75" : "text-muted"}>
          {t(
            `Within ${profile.service_radius_km} km of your workshop in ${profile.area}.`,
            `في نطاق ${profile.service_radius_km} كم من ورشتك في ${areaLabel("ar", profile.area)}.`,
          )}
        </p>
      </div>
      <Switch
        checked={on}
        disabled={change.isPending}
        label={t("Receive requests", "استقبال الطلبات")}
        onChange={(value) =>
          change.mutate(value, { onError: (e) => notify(e.message, "bad") })
        }
      />
    </div>
  );
}

function OfferCard({ offer }: { offer: TailorOffer }) {
  const { t, locale, href } = useI18n();
  const summary = useItemSummary();
  const status = OFFER_STATUS[offer.status];
  const fresh = offer.status === "pending";

  return (
    <Link
      href={href(`/tailor/offers/${offer.id}`)}
      className={clsx(
        "flex h-full animate-[rise_0.35s_ease-out] flex-col rounded-[20px] border bg-surface p-5 transition-colors hover:border-primary",
        fresh ? "border-2 border-tape" : "border-line",
      )}
    >
      <div className="flex items-start gap-4">
        <ServiceMark type={offer.service_type} />
        <div className="min-w-0 flex-1">
          <h3 className="text-lg">{serviceLabel(locale, offer.service_type)}</h3>
          <p className="text-muted">{summary(offer.items)}</p>
        </div>
      </div>
      <p className="mt-3 flex flex-wrap justify-between gap-x-4 text-sm">
        <span className="font-semibold">{areaLabel(locale, offer.area)}</span>
        <span className="text-muted">{distance(locale, offer.distance_km)}</span>
      </p>
      <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t-2 border-dashed border-line pt-3 max-md:mt-3 md:mt-4">
        {fresh ? (
          <>
            {offer.expires_at ? <Countdown until={offer.expires_at} /> : <Badge tone="warn">{status[locale]}</Badge>}
            <span className="rounded-lg bg-primary px-3 py-1.5 text-sm font-semibold text-primary-ink">{t("Send a quote", "أرسل عرضك")}</span>
          </>
        ) : (
          <>
            <Badge tone={status?.tone}>{status?.[locale] ?? offer.status}</Badge>
            {offer.proposed_price !== null && (
              <span className="text-sm">
                <strong className="font-display">{money(locale, offer.proposed_price)}</strong>{" "}
                <span className="text-muted">{days(locale, offer.proposed_days)}</span>
              </span>
            )}
          </>
        )}
      </div>
    </Link>
  );
}
