"use client";

import clsx from "clsx";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Camera, Check, LoaderCircle, Minus, Plus, X } from "lucide-react";
import { GarmentIcon, ServiceIcon } from "@/components/brand/icons";
import { useI18n, useToast } from "@/components/providers";
import { Button, controlClass, Dialog, Field, Notice, PageHeader, Panel, Skeleton } from "@/components/ui";
import { api, uploadPhoto } from "@/lib/api";
import { areaLabel } from "@/lib/areas";
import { IRONING_MINIMUM_EGP, ITEM_TYPES, itemLabel, SERVICE_TYPES, SERVICES, serviceLabel } from "@/lib/domain";
import { toRequest } from "@/lib/normalize";
import { useAction, useAddresses } from "@/lib/queries";
import type { RequestItem, ServiceType } from "@/lib/types";
import { AddressForm } from "../shared/address-form";
import { addressLines } from "../shared/request-parts";

type Upload = { id: string; preview: string; name: string; key?: string; error?: string };

const MAX_PHOTOS = 6;
const randomId = () => globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;

export function NewRequest() {
  const { t, locale, href } = useI18n();
  const router = useRouter();
  const notify = useToast();
  const addresses = useAddresses();

  const [step, setStep] = useState(0);
  const [service, setService] = useState<ServiceType | null>(null);
  const [items, setItems] = useState<RequestItem[]>([]);
  const [custom, setCustom] = useState("");
  const [photos, setPhotos] = useState<Upload[]>([]);
  const [notes, setNotes] = useState("");
  const [addressId, setAddressId] = useState("");
  const [adding, setAdding] = useState(false);
  const attempt = useRef({ payload: "", key: "" });

  const selectedId = addressId || addresses.data?.[0]?.id || "";
  const address = addresses.data?.find((a) => a.id === selectedId);
  const uploading = photos.some((p) => !p.key && !p.error);

  const steps = [t("Service", "الخدمة"), t("Pieces", "القطع"), t("Photos", "الصور"), t("Address", "العنوان")];
  const ready = [service !== null, items.length > 0, !uploading, Boolean(address)];

  const create = useAction(async () => {
    const body = {
      service_type: service,
      address_id: selectedId,
      items: items.map((i) => ({ ...i, notes: i.notes.trim() || undefined })),
      photo_keys: photos.flatMap((p) => (p.key ? [p.key] : [])),
      notes: notes.trim() || undefined,
    };
    // Same order retried gets the same key, so it is never created twice.
    const payload = JSON.stringify(body);
    if (attempt.current.payload !== payload) attempt.current = { payload, key: randomId() };
    const created = toRequest(
      await api("requests", { method: "POST", body, headers: { "x-idempotency-key": attempt.current.key } }),
    );
    notify(t("Request sent to nearby tailors", "تم إرسال الطلب للترزية القريبين"));
    router.push(href(`/customer/requests/${created.id}`));
    // This page stays mounted in the background, so start fresh for next time.
    attempt.current = { payload: "", key: "" };
    photos.forEach((p) => URL.revokeObjectURL(p.preview));
    setStep(0);
    setService(null);
    setItems([]);
    setPhotos([]);
    setNotes("");
  }, ["requests"]);

  const quantity = (type: string, delta: number) =>
    setItems((all) =>
      all.flatMap((item) => {
        if (item.item_type !== type) return [item];
        const next = item.quantity + delta;
        return next < 1 ? [] : [{ ...item, quantity: Math.min(next, 99) }];
      }),
    );

  const addItem = (type: string) => {
    if (items.some((i) => i.item_type === type)) quantity(type, 1);
    else setItems((all) => [...all, { item_type: type, quantity: 1, notes: "" }]);
  };

  const addCustom = () => {
    const type = custom.trim().toLowerCase();
    if (type) addItem(type);
    setCustom("");
  };

  const addPhotos = (files: FileList | null) => {
    const room = MAX_PHOTOS - photos.length;
    Array.from(files ?? [])
      .filter((f) => f.type.startsWith("image/"))
      .slice(0, room)
      .forEach((file) => {
        const id = randomId();
        setPhotos((all) => [...all, { id, name: file.name, preview: URL.createObjectURL(file) }]);
        const patch = (change: Partial<Upload>) =>
          setPhotos((all) => all.map((p) => (p.id === id ? { ...p, ...change } : p)));
        uploadPhoto(file).then(
          (key) => patch({ key }),
          (e: Error) => patch({ error: e.message }),
        );
      });
  };

  const next = () => setStep((s) => Math.min(s + 1, steps.length - 1));

  return (
    <>
      <PageHeader title={t("New request", "طلب جديد")} />

      <ol className="mb-6 grid grid-cols-4 overflow-hidden rounded-lg ring-1 ring-line">
        {steps.map((label, index) => (
          <li key={label} aria-current={index === step ? "step" : undefined}>
            <button
              type="button"
              disabled={index > step}
              onClick={() => setStep(index)}
              className={clsx(
                "flex min-h-12 w-full items-center justify-center gap-1.5 px-1 text-sm font-bold",
                index <= step ? "tape-ticks text-tape-ink" : "bg-surface text-muted",
              )}
            >
              {index < step ? <Check className="size-4" aria-hidden /> : <span>{index + 1}</span>}
              <span className={clsx(index !== step && "max-sm:sr-only")}>{label}</span>
            </button>
          </li>
        ))}
      </ol>

      <div className="grid items-start gap-6 lg:grid-cols-[1fr_18rem]">
        <form
          id="wizard"
          onSubmit={(event) => {
            event.preventDefault();
            if (!ready[step]) return;
            if (step < steps.length - 1) next();
            else if (!create.isPending) create.mutate(undefined);
          }}
          className="min-w-0"
        >
          <Panel>
            {step === 0 && (
              <fieldset>
                <legend className="mb-4 font-display text-lg font-bold">{t("What do you need?", "محتاج إيه؟")}</legend>
                <div className="grid gap-3">
                  {SERVICE_TYPES.map((type) => (
                    <label
                      key={type}
                      className={clsx(
                        "flex cursor-pointer items-center gap-4 rounded-2xl border-2 p-4 has-focus-visible:outline-3 has-focus-visible:outline-tape-deep",
                        service === type ? "border-primary bg-info-soft" : "border-line hover:border-primary/50",
                      )}
                    >
                      <input type="radio" name="service" className="sr-only" checked={service === type} onChange={() => setService(type)} />
                      <ServiceIcon type={type} className="size-12 shrink-0 text-primary" />
                      <span className="flex-1">
                        <span className="block font-display text-lg font-semibold">{SERVICES[type][locale]}</span>
                        <span className="block text-muted">{SERVICES[type].blurb[locale]}</span>
                      </span>
                      <span className={clsx("grid size-6 shrink-0 place-items-center rounded-full border-2", service === type ? "border-primary bg-primary text-primary-ink" : "border-line")}>
                        {service === type && <Check className="size-4" aria-hidden />}
                      </span>
                    </label>
                  ))}
                </div>
                {service === "ironing" && (
                  <div className="mt-4">
                    <Notice tone="warn">
                      {t(
                        `Ironing goes to tailors in your own area, and orders start at EGP ${IRONING_MINIMUM_EGP}.`,
                        `المكواة تذهب لترزية منطقتك فقط، والحد الأدنى للطلب ${IRONING_MINIMUM_EGP} ج.م.`,
                      )}
                    </Notice>
                  </div>
                )}
              </fieldset>
            )}

            {step === 1 && (
              <>
                <h2 className="mb-4 text-lg">{t("Which pieces?", "أي قطع؟")}</h2>
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                  {Object.keys(ITEM_TYPES).map((type) => {
                    const count = items.find((i) => i.item_type === type)?.quantity;
                    return (
                      <button
                        key={type}
                        type="button"
                        onClick={() => addItem(type)}
                        className={clsx(
                          "relative flex flex-col items-center gap-1.5 rounded-2xl border-2 p-3 text-sm font-semibold",
                          count ? "border-primary bg-info-soft" : "border-line hover:border-primary/50",
                        )}
                      >
                        <GarmentIcon type={type} className="size-10 text-primary" />
                        {itemLabel(locale, type)}
                        {count && (
                          <span className="absolute end-1.5 top-1.5 grid size-6 place-items-center rounded-full bg-tape text-xs font-bold text-tape-ink">
                            {count}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
                <div className="mt-3 flex gap-2">
                  <input
                    value={custom}
                    onChange={(e) => setCustom(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key !== "Enter") return;
                      e.preventDefault();
                      addCustom();
                    }}
                    maxLength={40}
                    aria-label={t("Another piece", "قطعة أخرى")}
                    placeholder={t("Something else, e.g. curtain", "قطعة أخرى، مثل ستارة")}
                    className={controlClass}
                  />
                  <Button variant="outline" onClick={addCustom} disabled={!custom.trim()}>
                    {t("Add", "إضافة")}
                  </Button>
                </div>

                {items.length > 0 && (
                  <ul className="mt-6 space-y-3">
                    {items.map((item) => (
                      <li key={item.item_type} className="rounded-2xl bg-surface-2 p-3 ring-1 ring-line">
                        <div className="flex items-center gap-3">
                          <GarmentIcon type={item.item_type} className="shrink-0 text-primary" />
                          <span className="min-w-0 flex-1 truncate font-semibold">{itemLabel(locale, item.item_type)}</span>
                          <div className="flex items-center gap-1" dir="ltr">
                            <Button variant="outline" size="sm" className="w-9 px-0!" onClick={() => quantity(item.item_type, -1)} aria-label={`${t("One less", "أقل")} ${itemLabel(locale, item.item_type)}`}>
                              {item.quantity === 1 ? <X className="size-4" aria-hidden /> : <Minus className="size-4" aria-hidden />}
                            </Button>
                            <output className="w-8 text-center font-display font-bold tabular-nums">{item.quantity}</output>
                            <Button variant="outline" size="sm" className="w-9 px-0!" onClick={() => quantity(item.item_type, 1)} aria-label={`${t("One more", "أكثر")} ${itemLabel(locale, item.item_type)}`}>
                              <Plus className="size-4" aria-hidden />
                            </Button>
                          </div>
                        </div>
                        <input
                          value={item.notes}
                          onChange={(e) => setItems((all) => all.map((i) => (i.item_type === item.item_type ? { ...i, notes: e.target.value } : i)))}
                          maxLength={300}
                          dir="auto"
                          aria-label={`${t("Instructions for", "تعليمات")} ${itemLabel(locale, item.item_type)}`}
                          placeholder={t("What should be done? e.g. shorten 3 cm", "المطلوب؟ مثل: تقصير 3 سم")}
                          className={clsx(controlClass, "mt-3")}
                        />
                      </li>
                    ))}
                  </ul>
                )}
              </>
            )}

            {step === 2 && (
              <div className="flex flex-col gap-5">
                <div>
                  <h2 className="text-lg">{t("Show the tailor", "ورّي الترزي")}</h2>
                  <p className="text-muted">{t("Photos help you get accurate prices. You can skip this.", "الصور تساعد في تسعير أدق. يمكنك تخطي هذه الخطوة.")}</p>
                </div>
                <ul className="flex flex-wrap gap-3">
                  {photos.map((photo) => (
                    <li key={photo.id} className="relative size-28">
                      {/* Local preview of a file the user just picked. */}
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={photo.preview} alt={photo.name} className={clsx("size-full rounded-2xl object-cover ring-1 ring-line", !photo.key && "opacity-50")} />
                      {!photo.key && !photo.error && <LoaderCircle className="absolute inset-0 m-auto size-6 animate-spin text-primary" aria-label={t("Uploading", "جاري الرفع")} />}
                      {photo.error && <span className="absolute inset-x-1 bottom-1 rounded-md bg-thread-soft px-1 text-center text-xs font-bold text-thread">{t("Failed", "فشل")}</span>}
                      <button
                        type="button"
                        onClick={() => {
                          URL.revokeObjectURL(photo.preview);
                          setPhotos((all) => all.filter((p) => p.id !== photo.id));
                        }}
                        aria-label={`${t("Remove photo", "حذف الصورة")} ${photo.name}`}
                        className="absolute -end-2 -top-2 grid size-7 place-items-center rounded-full bg-ink text-bg"
                      >
                        <X className="size-4" aria-hidden />
                      </button>
                    </li>
                  ))}
                  {photos.length < MAX_PHOTOS && (
                    <li>
                      <label className="flex size-28 cursor-pointer flex-col items-center justify-center gap-1 rounded-2xl border-2 border-dashed border-line text-sm font-semibold text-primary hover:border-primary has-focus-visible:outline-3 has-focus-visible:outline-tape-deep">
                        <Camera className="size-6" aria-hidden />
                        {t("Add photo", "أضف صورة")}
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp,image/heic"
                          multiple
                          className="sr-only"
                          onChange={(e) => {
                            addPhotos(e.target.files);
                            e.target.value = "";
                          }}
                        />
                      </label>
                    </li>
                  )}
                </ul>
                {photos.some((p) => p.error) && (
                  <Notice tone="bad">
                    <span dir="auto">{photos.find((p) => p.error)?.error}</span>
                  </Notice>
                )}
                <Field label={t("Anything else?", "ملاحظات أخرى؟")} optional>
                  {(id) => (
                    <textarea
                      id={id}
                      rows={3}
                      dir="auto"
                      maxLength={500}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder={t("Deadline, fabric, preferred pickup time", "الميعاد، نوع القماش، وقت الاستلام المناسب")}
                      className={clsx(controlClass, "py-2")}
                    />
                  )}
                </Field>
              </div>
            )}

            {step === 3 && (
              <fieldset>
                <legend className="mb-1 font-display text-lg font-bold">{t("Where should we pick up?", "نستلم من أين؟")}</legend>
                <p className="mb-4 text-muted">
                  {t("Tailors see only the area until you choose one.", "الترزية يرون المنطقة فقط إلى أن تختار.")}
                </p>
                {addresses.isPending && <Skeleton className="h-24" />}
                {addresses.error && <Notice tone="bad">{addresses.error.message}</Notice>}
                <div className="grid gap-3">
                  {addresses.data?.map((a) => {
                    const lines = addressLines(a, t);
                    return (
                      <label
                        key={a.id}
                        className={clsx(
                          "flex cursor-pointer items-start gap-3 rounded-2xl border-2 p-4 has-focus-visible:outline-3 has-focus-visible:outline-tape-deep",
                          selectedId === a.id ? "border-primary bg-info-soft" : "border-line",
                        )}
                      >
                        <input type="radio" name="address" className="mt-1.5 accent-(--primary)" checked={selectedId === a.id} onChange={() => setAddressId(a.id)} />
                        <span>
                          <span className="block font-display font-semibold" dir="auto">{a.label || areaLabel(locale, a.area)}</span>
                          <span className="block text-muted" dir="auto">{lines.first}</span>
                          <span className="block text-sm text-muted">{areaLabel(locale, a.area)}</span>
                        </span>
                      </label>
                    );
                  })}
                </div>
                <Button variant="outline" className="mt-3" onClick={() => setAdding(true)}>
                  <Plus className="size-4" aria-hidden />
                  {t("Add an address", "أضف عنوان")}
                </Button>
                {create.error && (
                  <div className="mt-4">
                    <Notice tone="bad">
                      <span dir="auto">{create.error.message}</span>
                    </Notice>
                  </div>
                )}
              </fieldset>
            )}
          </Panel>

          <div className="mt-4 flex justify-between gap-3">
            <Button variant="ghost" onClick={() => setStep(step - 1)} className={clsx(step === 0 && "invisible")}>
              {t("Back", "رجوع")}
            </Button>
            <Button
              type="submit"
              size="lg"
              variant={step === steps.length - 1 ? "tape" : "primary"}
              disabled={!ready[step]}
              busy={create.isPending}
            >
              {step === steps.length - 1 ? t("Send request", "إرسال الطلب") : t("Continue", "متابعة")}
            </Button>
          </div>
        </form>

        {/* the order slip, filling in as you go */}
        <aside className="sticky top-6 hidden rounded-t-[2.5rem] border border-line bg-surface p-5 pt-10 shadow-lift lg:block">
          <span className="absolute inset-x-0 top-3 mx-auto size-4 rounded-full border-2 border-line bg-bg" aria-hidden />
          <h2 className="text-center text-base">{t("Your order slip", "ملخص طلبك")}</h2>
          <div className="stitch my-4 text-thread" aria-hidden />
          <p className="font-display text-xl font-bold">{service ? serviceLabel(locale, service) : t("Choose a service", "اختر الخدمة")}</p>
          <ul className="mt-3 space-y-2">
            {items.map((i) => (
              <li key={i.item_type} className="flex justify-between gap-3">
                <span className="truncate">{itemLabel(locale, i.item_type)}</span>
                <span className="font-bold tabular-nums">× {i.quantity}</span>
              </li>
            ))}
            {items.length === 0 && <li className="text-muted">{t("No pieces yet", "لم تضف قطعًا بعد")}</li>}
          </ul>
          <div className="stitch my-4 text-line" aria-hidden />
          <p className="text-sm text-muted">
            {locale === "ar" ? `الصور: ${photos.length}` : `Photos: ${photos.length}`}
          </p>
          {step === 3 && address && <p className="text-sm text-muted">{areaLabel(locale, address.area)}</p>}
        </aside>
      </div>

      <Dialog open={adding} onClose={() => setAdding(false)} title={t("New address", "عنوان جديد")}>
        <AddressForm
          onSaved={(saved) => {
            setAddressId(saved.id);
            setAdding(false);
          }}
        />
      </Dialog>
    </>
  );
}
