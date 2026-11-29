"use client";

import { LocateFixed, MapPinCheck } from "lucide-react";
import { useState } from "react";
import { useI18n } from "@/components/providers";
import { Button, Input } from "@/components/ui";
import { AREAS, findArea } from "@/lib/areas";

export type Place = { area: string; city: string; latitude: number | null; longitude: number | null };

/**
 * Area, city and coordinates. Picking a known area fills in its centre;
 * "Use my location" replaces that with the device position.
 */
export function LocationFields({ value, onChange }: { value: Place; onChange: (place: Place) => void }) {
  const { t, locale } = useI18n();
  const [precise, setPrecise] = useState(false);
  const [locating, setLocating] = useState(false);
  const [problem, setProblem] = useState("");

  const pickArea = (area: string) => {
    const known = findArea(area);
    onChange({
      area,
      city: known?.city ?? value.city,
      latitude: precise ? value.latitude : (known?.latitude ?? value.latitude),
      longitude: precise ? value.longitude : (known?.longitude ?? value.longitude),
    });
  };

  const locate = () => {
    if (!navigator.geolocation) {
      setProblem(t("This browser can't share a location.", "المتصفح لا يدعم تحديد الموقع."));
      return;
    }
    setLocating(true);
    setProblem("");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setLocating(false);
        setPrecise(true);
        onChange({
          ...value,
          latitude: Number(coords.latitude.toFixed(6)),
          longitude: Number(coords.longitude.toFixed(6)),
        });
      },
      () => {
        setLocating(false);
        setProblem(t("We couldn't read your location. Pick an area or type the coordinates.", "تعذر تحديد موقعك. اختر المنطقة أو اكتب الإحداثيات."));
      },
      { enableHighAccuracy: true, timeout: 10_000 },
    );
  };

  const coordinate = (key: "latitude" | "longitude", label: string, limit: number) => (
    <Input
      label={label}
      type="number"
      step="any"
      min={-limit}
      max={limit}
      dir="ltr"
      value={value[key] ?? ""}
      onChange={(e) => {
        setPrecise(true);
        onChange({ ...value, [key]: e.target.value === "" ? null : Number(e.target.value) });
      }}
    />
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          label={t("Area", "المنطقة")}
          list="area-options"
          autoComplete="off"
          value={value.area}
          onChange={(e) => pickArea(e.target.value)}
          placeholder={t("e.g. Maadi", "مثال: Maadi")}
        />
        <datalist id="area-options">
          {AREAS.map((a) => (
            <option key={a.value} value={a.value}>
              {locale === "ar" ? a.ar : a.city}
            </option>
          ))}
        </datalist>
        <Input label={t("City", "المحافظة")} value={value.city} onChange={(e) => onChange({ ...value, city: e.target.value })} />
      </div>

      <div className="rounded-2xl bg-surface-2 p-4 ring-1 ring-line">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="flex items-center gap-2 text-sm font-semibold">
            <MapPinCheck className={value.latitude === null ? "size-5 text-muted" : "size-5 text-ok"} aria-hidden />
            {value.latitude === null
              ? t("Location not set", "لم يتم تحديد الموقع")
              : precise
                ? t("Exact location set", "تم تحديد الموقع بدقة")
                : t("Using the centre of the area", "نستخدم مركز المنطقة")}
          </p>
          <Button variant="outline" size="sm" busy={locating} onClick={locate}>
            <LocateFixed className="size-4" aria-hidden />
            {t("Use my location", "استخدم موقعي")}
          </Button>
        </div>
        {problem && <p className="mt-2 text-sm text-thread">{problem}</p>}
        <details className="mt-3" open={value.latitude === null && value.area !== "" && !findArea(value.area)}>
          <summary className="text-sm text-muted">{t("Edit coordinates", "تعديل الإحداثيات")}</summary>
          <div className="mt-3 grid grid-cols-2 gap-3">
            {coordinate("latitude", t("Latitude", "خط العرض"), 90)}
            {coordinate("longitude", t("Longitude", "خط الطول"), 180)}
          </div>
        </details>
      </div>
    </div>
  );
}
