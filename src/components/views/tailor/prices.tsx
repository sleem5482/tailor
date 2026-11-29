"use client";

import { Tags, Trash2 } from "lucide-react";
import { useState } from "react";
import { GarmentIcon, ServiceIcon } from "@/components/brand/icons";
import { useI18n, useToast } from "@/components/providers";
import { Button, controlClass, Empty, ErrorState, Field, Notice, PageHeader, PageSkeleton, Panel } from "@/components/ui";
import { api } from "@/lib/api";
import { ITEM_TYPES, itemLabel, SERVICE_TYPES, serviceLabel } from "@/lib/domain";
import { money } from "@/lib/format";
import { useAction, usePrices } from "@/lib/queries";
import type { ServiceType } from "@/lib/types";

const OTHER = "__other";

export function Prices() {
  const { t, locale } = useI18n();
  const notify = useToast();
  const prices = usePrices();
  const [service, setService] = useState<ServiceType>("alteration");
  const [item, setItem] = useState("trousers");
  const [custom, setCustom] = useState("");
  const [price, setPrice] = useState("");

  const add = useAction(
    () =>
      api("tailors/me/prices", {
        method: "POST",
        body: { service_type: service, item_type: item === OTHER ? custom.trim().toLowerCase() : item, price: Number(price) },
      }),
    ["prices"],
    () => {
      setPrice("");
      setCustom("");
      notify(t("Price saved", "تم حفظ السعر"));
    },
  );
  const remove = useAction(
    (id: string) => api(`tailors/me/prices/${encodeURIComponent(id)}`, { method: "DELETE" }),
    ["prices"],
    () => notify(t("Price removed", "تم حذف السعر")),
  );

  return (
    <>
      <PageHeader
        title={t("Price list", "قائمة الأسعار")}
        description={t("Used to suggest a total when you quote.", "تُستخدم لاقتراح الإجمالي عند تقديم عرض.")}
      />
      <div className="grid items-start gap-6 lg:grid-cols-[1.35fr_1fr]">
        <div className="order-2 flex min-w-0 flex-col gap-5 lg:order-1">
          {prices.isPending && <PageSkeleton />}
          {prices.error && !prices.data && <ErrorState error={prices.error} retry={() => prices.refetch()} />}
          {prices.data?.length === 0 && (
            <Empty icon={<Tags className="size-6" aria-hidden />} title={t("No prices yet", "لا توجد أسعار بعد")}>
              {t("Add the pieces you work on most.", "أضف القطع التي تعمل عليها كثيرًا.")}
            </Empty>
          )}
          {SERVICE_TYPES.map((type) => {
            const rows = prices.data?.filter((p) => p.service_type === type) ?? [];
            if (!rows.length) return null;
            return (
              <Panel key={type}>
                <h2 className="mb-2 flex items-center gap-2 text-lg">
                  <ServiceIcon type={type} className="text-primary" />
                  {serviceLabel(locale, type)}
                </h2>
                <ul className="divide-y divide-line">
                  {rows.map((row) => (
                    <li key={row.id} className="flex items-center gap-3 py-2">
                      <GarmentIcon type={row.item_type} className="text-muted" />
                      <span className="shrink-0 font-semibold">{itemLabel(locale, row.item_type)}</span>
                      <span className="stitch min-w-4 flex-1 text-line" aria-hidden />
                      <span className="font-display font-bold tabular-nums">{money(locale, row.price)}</span>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="w-9 px-0!"
                        busy={remove.isPending && remove.variables === row.id}
                        aria-label={`${t("Remove price for", "حذف سعر")} ${itemLabel(locale, row.item_type)}`}
                        onClick={() =>
                          remove.mutate(row.id, { onError: (e) => notify(e.message, "bad") })
                        }
                      >
                        {!(remove.isPending && remove.variables === row.id) && <Trash2 className="size-4" aria-hidden />}
                      </Button>
                    </li>
                  ))}
                </ul>
              </Panel>
            );
          })}
        </div>

        <Panel className="order-1 lg:order-2">
          <form
            className="flex flex-col gap-4"
            onSubmit={(event) => {
              event.preventDefault();
              add.mutate(undefined);
            }}
          >
            <h2 className="text-lg">{t("Add or update a price", "أضف أو عدّل سعرًا")}</h2>
            <Field label={t("Service", "الخدمة")}>
              {(id) => (
                <select id={id} value={service} onChange={(e) => setService(e.target.value as ServiceType)} className={controlClass}>
                  {SERVICE_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {serviceLabel(locale, type)}
                    </option>
                  ))}
                </select>
              )}
            </Field>
            <Field label={t("Piece", "القطعة")}>
              {(id) => (
                <select id={id} value={item} onChange={(e) => setItem(e.target.value)} className={controlClass}>
                  {Object.keys(ITEM_TYPES).map((type) => (
                    <option key={type} value={type}>
                      {itemLabel(locale, type)}
                    </option>
                  ))}
                  <option value={OTHER}>{t("Something else", "قطعة أخرى")}</option>
                </select>
              )}
            </Field>
            {item === OTHER && (
              <Field label={t("Name of the piece", "اسم القطعة")}>
                {(id) => <input id={id} required dir="auto" maxLength={40} value={custom} onChange={(e) => setCustom(e.target.value)} className={controlClass} />}
              </Field>
            )}
            <Field label={t("Price per piece in EGP", "سعر القطعة بالجنيه")}>
              {(id) => (
                <input id={id} type="number" inputMode="decimal" min={1} step="any" required dir="ltr" value={price} onChange={(e) => setPrice(e.target.value)} className={controlClass} />
              )}
            </Field>
            {add.error && (
              <Notice tone="bad">
                <span dir="auto">{add.error.message}</span>
              </Notice>
            )}
            <Button type="submit" busy={add.isPending}>
              {t("Save price", "حفظ السعر")}
            </Button>
          </form>
        </Panel>
      </div>
    </>
  );
}
