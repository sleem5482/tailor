"use client";

import { MapPin, Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { useI18n, useToast } from "@/components/providers";
import { Button, Dialog, Empty, ErrorState, Notice, PageHeader, PageSkeleton, Panel } from "@/components/ui";
import { api } from "@/lib/api";
import { areaLabel } from "@/lib/areas";
import { useAction, useAddresses } from "@/lib/queries";
import type { Address } from "@/lib/types";
import { AddressForm } from "../shared/address-form";
import { AddressBlock } from "../shared/request-parts";

export function Addresses() {
  const { t, locale } = useI18n();
  const notify = useToast();
  const addresses = useAddresses();
  const [editing, setEditing] = useState<Address | "new" | null>(null);
  const [removing, setRemoving] = useState<Address | null>(null);
  const remove = useAction(
    (id: string) => api(`me/addresses/${encodeURIComponent(id)}`, { method: "DELETE" }),
    ["addresses"],
    () => {
      setRemoving(null);
      notify(t("Address deleted", "تم حذف العنوان"));
    },
  );

  const add = (
    <Button onClick={() => setEditing("new")}>
      <Plus className="size-4" aria-hidden />
      {t("Add an address", "أضف عنوان")}
    </Button>
  );

  return (
    <>
      <PageHeader
        title={t("Addresses", "العناوين")}
        description={t("Where tailors collect and return your pieces.", "أماكن استلام وإرجاع قطعك.")}
        action={addresses.data?.length ? add : undefined}
      />
      {addresses.isPending && <PageSkeleton />}
      {addresses.error && !addresses.data && <ErrorState error={addresses.error} retry={() => addresses.refetch()} />}
      {addresses.data?.length === 0 && (
        <Empty icon={<MapPin className="size-6" aria-hidden />} title={t("No addresses yet", "لا توجد عناوين بعد")} action={add}>
          {t("Save one to send your first request.", "احفظ عنوانًا لترسل أول طلب.")}
        </Empty>
      )}
      <ul className="grid gap-4 md:grid-cols-2">
        {addresses.data?.map((address) => (
          <li key={address.id}>
            <Panel className="flex h-full flex-col">
              <h2 className="mb-3 text-lg" dir="auto">{address.label || areaLabel(locale, address.area)}</h2>
              <AddressBlock address={address} />
              <div className="mt-auto flex gap-2 pt-5">
                <Button variant="outline" size="sm" onClick={() => setEditing(address)}>
                  <Pencil className="size-4" aria-hidden />
                  {t("Edit", "تعديل")}
                </Button>
                <Button variant="ghost" size="sm" onClick={() => setRemoving(address)}>
                  <Trash2 className="size-4" aria-hidden />
                  {t("Delete", "حذف")}
                </Button>
              </div>
            </Panel>
          </li>
        ))}
      </ul>

      <Dialog
        open={editing !== null}
        onClose={() => setEditing(null)}
        title={editing === "new" ? t("New address", "عنوان جديد") : t("Edit address", "تعديل العنوان")}
      >
        {editing !== null && (
          <AddressForm address={editing === "new" ? undefined : editing} onSaved={() => setEditing(null)} />
        )}
      </Dialog>

      <Dialog
        open={removing !== null}
        onClose={() => {
          setRemoving(null);
          remove.reset();
        }}
        title={t("Delete this address?", "حذف هذا العنوان؟")}
      >
        {removing && <AddressBlock address={removing} />}
        {remove.error && (
          <div className="mt-4">
            <Notice tone="bad">
              <span dir="auto">{remove.error.message}</span>
            </Notice>
          </div>
        )}
        <div className="mt-5 flex justify-end gap-3">
          <Button variant="ghost" onClick={() => setRemoving(null)}>
            {t("Keep it", "إبقاؤه")}
          </Button>
          <Button
            variant="danger"
            busy={remove.isPending}
            onClick={() => removing && remove.mutate(removing.id)}
          >
            {t("Delete address", "حذف العنوان")}
          </Button>
        </div>
      </Dialog>
    </>
  );
}
