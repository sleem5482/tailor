"use client";

import clsx from "clsx";
import { Check } from "lucide-react";
import { useI18n } from "@/components/providers";

/**
 * A garment claim tag carrying a one-time handoff code.
 * `used` marks a code that has already been verified.
 */
export function ClaimTag({
  title,
  code,
  hint,
  used,
  quiet,
  className,
}: {
  title: string;
  code: string;
  hint: string;
  used?: boolean;
  quiet?: boolean;
  className?: string;
}) {
  const { t } = useI18n();
  return (
    <figure className={clsx("relative w-full max-w-64 pt-5 drop-shadow-[0_10px_14px_rgb(8_12_40/0.18)]", className)}>
      <svg viewBox="0 0 60 44" className="absolute start-1/2 top-0 z-10 h-11 w-15 -translate-x-1/2 rtl:translate-x-1/2" aria-hidden>
        <path d="M30 38C8 30 12 2 30 4s22 24 4 32" fill="none" stroke="var(--thread)" strokeWidth="2.2" strokeLinecap="round" />
      </svg>
      <div
        className={clsx(
          "px-5 pb-5 pt-11 text-center [clip-path:polygon(20%_0,80%_0,100%_15%,100%_100%,0_100%,0_15%)]",
          used || quiet ? "bg-surface-2 text-muted" : "bg-tape text-tape-ink",
        )}
      >
        <span
          className="absolute start-1/2 top-8 size-4 -translate-x-1/2 rounded-full bg-surface ring-3 ring-black/15 rtl:translate-x-1/2"
          aria-hidden
        />
        <figcaption className="mt-1 font-display text-sm font-semibold">{title}</figcaption>
        <div className="stitch my-3 opacity-40" aria-hidden />
        <output
          dir="ltr"
          className={clsx(
            "block font-display text-[2rem] font-extrabold leading-none tracking-[0.14em] tabular-nums",
            used && "line-through decoration-2 opacity-50",
          )}
        >
          {code}
        </output>
        <p className="mt-3 flex items-center justify-center gap-1.5 text-[0.82rem] font-medium leading-snug">
          {used ? (
            <>
              <Check className="size-4 text-ok" aria-hidden />
              {t("Verified", "تم التأكيد")}
            </>
          ) : (
            hint
          )}
        </p>
      </div>
    </figure>
  );
}
