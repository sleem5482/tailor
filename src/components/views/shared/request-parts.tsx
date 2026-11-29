"use client";

import clsx from "clsx";
import Link from "next/link";
import { ArrowLeft, ImageOff, KeyRound, MapPin, SendHorizontal } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { GarmentIcon, ServiceIcon } from "@/components/brand/icons";
import { TapeTrack } from "@/components/brand/tape-track";
import { useI18n, useToast } from "@/components/providers";
import { Badge, Button, controlClass, Notice, Panel, Skeleton } from "@/components/ui";
import { api, mediaUrl } from "@/lib/api";
import { areaLabel, cityLabel } from "@/lib/areas";
import { itemLabel, REQUEST_STATUS, serviceLabel } from "@/lib/domain";
import { dateTime, money, timeOnly } from "@/lib/format";
import { useAction, useMessages } from "@/lib/queries";
import type { Address, RequestItem, ServiceRequest, ServiceType } from "@/lib/types";

export function BackLink({ to, children }: { to: string; children: React.ReactNode }) {
  const { href } = useI18n();
  return (
    <Link href={href(to)} className="mb-4 inline-flex items-center gap-2 text-sm font-semibold text-muted hover:text-ink">
      <ArrowLeft className="size-4 rtl:rotate-180" aria-hidden />
      {children}
    </Link>
  );
}

export function StatusBadge({ status }: { status: ServiceRequest["status"] }) {
  const { locale } = useI18n();
  const known = REQUEST_STATUS[status];
  return <Badge tone={known?.tone ?? "neutral"}>{known?.[locale] ?? status}</Badge>;
}

export function ServiceMark({ type, className }: { type: ServiceType; className?: string }) {
  return (
    <span className={clsx("grid size-14 shrink-0 place-items-center rounded-2xl bg-info-soft text-primary", className)}>
      <ServiceIcon type={type} className="size-8" />
    </span>
  );
}

export function useItemSummary() {
  const { locale } = useI18n();
  return (items: RequestItem[]) =>
    items.map((i) => `${i.quantity} × ${itemLabel(locale, i.item_type)}`).join(locale === "ar" ? "، " : ", ");
}

/** A request in a list: used by customers and tailors. */
export function RequestCard({ request, to }: { request: ServiceRequest; to: string }) {
  const { locale, href } = useI18n();
  const summary = useItemSummary();
  return (
    <Link
      href={href(to)}
      className="block rounded-[20px] border border-line bg-surface p-4 transition-colors hover:border-primary sm:p-5"
    >
      <div className="flex items-start gap-4">
        <ServiceMark type={request.service_type} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-lg">{serviceLabel(locale, request.service_type)}</h3>
            <StatusBadge status={request.status} />
          </div>
          <p className="truncate text-muted">{summary(request.items)}</p>
          <div className="mt-1 flex flex-wrap justify-between gap-x-4 text-sm text-muted">
            <span>{request.tailor?.name || areaLabel(locale, request.area)}</span>
            <span suppressHydrationWarning>{dateTime(locale, request.created_at)}</span>
          </div>
        </div>
      </div>
      <div className="mt-4">
        <TapeTrack status={request.status} compact />
      </div>
    </Link>
  );
}

export function PhotoStrip({ keys }: { keys: string[] }) {
  return (
    <ul className="flex flex-wrap gap-2">
      {keys.map((key) => (
        <li key={key}>
          <Photo storageKey={key} />
        </li>
      ))}
    </ul>
  );
}

function Photo({ storageKey }: { storageKey: string }) {
  const { t } = useI18n();
  const [failed, setFailed] = useState(false);
  const name = storageKey.split("/").pop() ?? storageKey;
  if (failed) {
    return (
      <span className="flex size-24 flex-col items-center justify-center gap-1 rounded-xl bg-surface-2 p-2 text-muted ring-1 ring-line" title={name}>
        <ImageOff className="size-5" aria-hidden />
        <span className="w-full truncate text-center text-xs">{name}</span>
      </span>
    );
  }
  return (
    <a href={mediaUrl(storageKey)} target="_blank" rel="noreferrer">
      {/* Private, short-lived files: served as they are, not optimised. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={mediaUrl(storageKey)}
        alt={t("Photo attached to the request", "صورة مرفقة بالطلب")}
        onError={() => setFailed(true)}
        // The image may already have failed before React attached the handler.
        ref={(img) => {
          if (img?.complete && img.naturalWidth === 0) setFailed(true);
        }}
        className="size-24 rounded-xl object-cover ring-1 ring-line"
      />
    </a>
  );
}

export function ItemList({ items }: { items: RequestItem[] }) {
  const { locale } = useI18n();
  return (
    <ul className="divide-y divide-line">
      {items.map((item, index) => (
        <li key={`${item.item_type}-${index}`} className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
          <GarmentIcon type={item.item_type} className="size-8 shrink-0 text-primary" />
          <div className="min-w-0 flex-1">
            <p className="font-semibold">{itemLabel(locale, item.item_type)}</p>
            {item.notes && (
              <p className="text-sm text-muted" dir="auto">
                {item.notes}
              </p>
            )}
          </div>
          <span className="font-display font-bold tabular-nums">× {item.quantity}</span>
        </li>
      ))}
    </ul>
  );
}

export function addressLines(address: Address, t: (en: string, ar: string) => string) {
  const first = [address.building, address.street].filter(Boolean).join(" ");
  const second = [
    address.floor && `${t("Floor", "الدور")} ${address.floor}`,
    address.apartment && `${t("Flat", "شقة")} ${address.apartment}`,
  ]
    .filter(Boolean)
    .join(t(", ", "، "));
  return { first, second };
}

export function AddressBlock({ address }: { address: Address }) {
  const { t, locale } = useI18n();
  const { first, second } = addressLines(address, t);
  return (
    <address className="flex items-start gap-3 not-italic">
      <MapPin className="mt-1 size-5 shrink-0 text-thread" aria-hidden />
      <span>
        <span className="block font-semibold" dir="auto">{first}</span>
        {second && <span className="block text-muted">{second}</span>}
        <span className="block text-muted">
          {[areaLabel(locale, address.area), cityLabel(locale, address.city)].filter(Boolean).join(t(", ", "، "))}
        </span>
      </span>
    </address>
  );
}

export function OrderSummary({ request }: { request: ServiceRequest }) {
  const { t, locale } = useI18n();
  return (
    <Panel>
      <h2 className="mb-4 text-lg">{t("Order", "تفاصيل الطلب")}</h2>
      <ItemList items={request.items} />
      {request.notes && (
        <p className="mt-4 rounded-xl bg-surface-2 p-3 text-sm" dir="auto">
          {request.notes}
        </p>
      )}
      {request.photo_keys.length > 0 && (
        <div className="mt-4">
          <PhotoStrip keys={request.photo_keys} />
        </div>
      )}
      <div className="stitch my-5 text-line" aria-hidden />
      {request.address ? (
        <AddressBlock address={request.address} />
      ) : (
        <p className="text-muted">{areaLabel(locale, request.area)}</p>
      )}
      {request.agreed_price !== null && (
        <p className="mt-4 flex items-baseline justify-between">
          <span className="text-muted">{t("Agreed price", "السعر المتفق عليه")}</span>
          <span className="font-display text-xl font-bold">{money(locale, request.agreed_price)}</span>
        </p>
      )}
    </Panel>
  );
}

export function HandoffVerify({ requestId, stage }: { requestId: string; stage: "pickup" | "return" }) {
  const { t } = useI18n();
  const notify = useToast();
  const [code, setCode] = useState("");
  const verify = useAction(
    (value: string) => api(`requests/${encodeURIComponent(requestId)}/handoff/verify`, { method: "POST", body: { stage, code: value } }),
    ["request", "requests"],
    () => {
      setCode("");
      notify(stage === "pickup" ? t("Pickup confirmed", "تم تأكيد الاستلام") : t("Return confirmed", "تم تأكيد الإرجاع"));
    },
  );

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        verify.mutate(code);
      }}
      className="flex flex-col gap-3"
    >
      <label htmlFor={`code-${stage}`} className="flex items-center gap-2 text-sm font-semibold">
        <KeyRound className="size-4" aria-hidden />
        {stage === "pickup" ? t("Pickup code", "كود الاستلام") : t("Return code", "كود الإرجاع")}
      </label>
      <div className="flex flex-wrap gap-3">
        <input
          id={`code-${stage}`}
          dir="ltr"
          inputMode="numeric"
          autoComplete="off"
          required
          minLength={4}
          maxLength={8}
          placeholder="••••••"
          value={code}
          onChange={(e) => {
            setCode(e.target.value.replace(/\D/g, ""));
            verify.reset();
          }}
          className={clsx(controlClass, "h-13 max-w-52 text-center font-display text-2xl! font-bold tracking-[0.3em]")}
        />
        <Button type="submit" size="lg" busy={verify.isPending}>
          {stage === "pickup" ? t("Confirm pickup", "تأكيد الاستلام") : t("Confirm return", "تأكيد الإرجاع")}
        </Button>
      </div>
      {verify.error && (
        <Notice tone="bad">
          <span dir="auto">{verify.error.message}</span>
        </Notice>
      )}
    </form>
  );
}

export function Chat({ requestId, myId, open, otherName }: { requestId: string; myId: string; open: boolean; otherName: string }) {
  const { t, locale } = useI18n();
  const messages = useMessages(requestId, open);
  const [draft, setDraft] = useState("");
  const log = useRef<HTMLDivElement>(null);
  const send = useAction(
    (body: string) => api(`requests/${encodeURIComponent(requestId)}/messages`, { method: "POST", body: { body } }),
    ["messages"],
    () => setDraft(""),
  );

  const count = messages.data?.length ?? 0;
  useEffect(() => {
    // Scroll the log only, never the page.
    log.current?.scrollTo({ top: log.current.scrollHeight });
  }, [count]);

  return (
    <Panel className="flex flex-col">
      <h2 className="mb-3 text-lg">
        {t("Messages with", "الرسائل مع")} <span dir="auto">{otherName}</span>
      </h2>
      <div ref={log} role="log" className="flex max-h-80 min-h-32 flex-col gap-2 overflow-y-auto rounded-2xl bg-surface-2 p-3">
        {messages.isPending && <Skeleton className="h-20" />}
        {messages.error && <p className="text-sm text-thread">{messages.error.message}</p>}
        {messages.data?.length === 0 && (
          <p className="m-auto text-center text-sm text-muted">
            {t("No messages yet. Ask a question or agree on a time.", "لا توجد رسائل بعد. اسأل أو اتفق على موعد.")}
          </p>
        )}
        {messages.data?.map((message) => {
          const mine = message.sender_id === myId;
          return (
            <div
              key={message.id}
              className={clsx(
                "max-w-[85%] rounded-2xl px-3.5 py-2",
                mine ? "self-end rounded-ee-sm bg-primary text-primary-ink" : "self-start rounded-es-sm bg-surface ring-1 ring-line",
              )}
            >
              <p className="whitespace-pre-wrap break-words text-start" dir="auto">
                {message.body}
              </p>
              <p className="text-end text-[0.7rem] opacity-70">
                <span className="sr-only">{mine ? t("You", "أنت") : otherName} </span>
                {timeOnly(locale, message.created_at)}
              </p>
            </div>
          );
        })}
      </div>
      {open && (
        <form
          className="mt-3 flex gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            const body = draft.trim();
            if (body && !send.isPending) send.mutate(body);
          }}
        >
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            aria-label={t("Message", "الرسالة")}
            placeholder={t("Write a message", "اكتب رسالة")}
            maxLength={1000}
            dir="auto"
            className={controlClass}
          />
          <Button type="submit" busy={send.isPending} aria-label={t("Send message", "إرسال الرسالة")}>
            {!send.isPending && <SendHorizontal className="size-4.5 rtl:rotate-180" aria-hidden />}
          </Button>
        </form>
      )}
      {send.error && <p className="mt-2 text-sm text-thread">{send.error.message}</p>}
    </Panel>
  );
}
