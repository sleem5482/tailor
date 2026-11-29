"use client";

import { useState } from "react";
import { useI18n, useToast } from "@/components/providers";
import { Button, Input, Notice } from "@/components/ui";
import { api } from "@/lib/api";
import { toAddress } from "@/lib/normalize";
import { useAction } from "@/lib/queries";
import type { Address, AddressInput } from "@/lib/types";
import { LocationFields } from "./location-fields";

const EMPTY: AddressInput = {
  label: "",
  street: "",
  building: "",
  floor: "",
  apartment: "",
  area: "",
  city: "",
  latitude: null,
  longitude: null,
};

export function AddressForm({ address, onSaved }: { address?: Address; onSaved: (saved: Address) => void }) {
  const { t } = useI18n();
  const notify = useToast();
  const [form, setForm] = useState<AddressInput>(() => {
    if (!address) return EMPTY;
    const { id: _id, ...rest } = address;
    return rest;
  });
  const [missingLocation, setMissingLocation] = useState(false);
  const save = useAction(
    async (body: AddressInput) => {
      const path = address ? `me/addresses/${encodeURIComponent(address.id)}` : "me/addresses";
      const saved = toAddress(await api(path, { method: address ? "PUT" : "POST", body }));
      onSaved(saved);
    },
    ["addresses"],
    () => notify(t("Address saved", "تم حفظ العنوان")),
  );

  const text = (key: "label" | "street" | "building" | "floor" | "apartment", label: string, optional = true) => (
    <Input label={label} optional={optional} dir="auto" value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} />
  );

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        event.stopPropagation();
        const unset = form.latitude === null || form.longitude === null;
        setMissingLocation(unset);
        if (!unset) save.mutate(form);
      }}
    >
      {text("label", t("Name this address", "اسم العنوان"))}
      {text("street", t("Street", "الشارع"), false)}
      <div className="grid grid-cols-3 gap-3">
        {text("building", t("Building", "العمارة"))}
        {text("floor", t("Floor", "الدور"))}
        {text("apartment", t("Flat", "الشقة"))}
      </div>
      <LocationFields value={form} onChange={(place) => setForm({ ...form, ...place })} />
      {missingLocation && <Notice tone="bad">{t("Set the location so nearby tailors can be found.", "حدد الموقع حتى نجد الترزية القريبين.")}</Notice>}
      {save.error && (
        <Notice tone="bad">
          <span dir="auto">{save.error.message}</span>
        </Notice>
      )}
      <Button type="submit" busy={save.isPending}>
        {t("Save address", "حفظ العنوان")}
      </Button>
    </form>
  );
}
