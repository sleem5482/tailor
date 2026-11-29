"use client";

import clsx from "clsx";
import { useI18n } from "@/components/providers";
import { REQUEST_STATUS, TRACK, TRACK_LABELS } from "@/lib/domain";
import type { RequestStatus } from "@/lib/types";

const stageOf = (status: RequestStatus) => TRACK.indexOf(status === "returned" ? "ready" : status);

/** Order progress drawn on a measuring tape: the further along, the more tape is pulled out. */
export function TapeTrack({ status, compact }: { status: RequestStatus; compact?: boolean }) {
  const { locale, t } = useI18n();
  const current = stageOf(status);
  const stopped = current < 0;
  const filled = stopped ? 0 : status === "delivered" ? 100 : ((current + 0.5) / TRACK.length) * 100;
  const summary = REQUEST_STATUS[status]?.[locale] ?? status;

  const bar = (
    <div className={clsx("relative overflow-hidden rounded-md bg-surface-2 ring-1 ring-line", compact ? "h-3" : "h-7")}>
      <div className="tape-ticks absolute inset-0 bg-transparent! opacity-20 dark:invert" />
      {!stopped && (
        <div className="unroll absolute inset-y-0 start-0" style={{ width: `${filled}%` }}>
          <div className="tape-ticks size-full" />
          {filled < 100 && <div className="absolute inset-y-0 end-0 w-1.5 bg-denim dark:bg-ink" />}
        </div>
      )}
    </div>
  );

  if (compact) {
    return (
      <div role="img" aria-label={`${t("Progress", "التقدم")}: ${summary}`}>
        {bar}
      </div>
    );
  }

  return (
    <div>
      <div className="hidden sm:block">
        {bar}
        <ol className="mt-2 grid grid-cols-6">
          {TRACK.map((stage, index) => (
            <li
              key={stage}
              aria-current={index === current ? "step" : undefined}
              className={clsx(
                "px-1 text-center text-[0.82rem]",
                index === current ? "font-bold text-ink" : index < current ? "text-ink" : "text-muted",
              )}
            >
              {TRACK_LABELS[stage][locale]}
            </li>
          ))}
        </ol>
      </div>

      <ol className="sm:hidden">
        {TRACK.map((stage, index) => (
          <li key={stage} aria-current={index === current ? "step" : undefined} className="flex items-stretch gap-3">
            <span
              aria-hidden
              className={clsx(
                "relative w-4 first:rounded-t",
                index === 0 && "rounded-t-md",
                index === TRACK.length - 1 && "rounded-b-md",
                index <= current ? "bg-tape" : "bg-line",
              )}
            >
              <span className={clsx("absolute start-0 top-1/2 h-px w-2.5", index <= current ? "bg-tape-ink" : "bg-muted/50")} />
              {index === current && status !== "delivered" && (
                <span className="absolute inset-x-0 bottom-0 h-1.5 bg-denim dark:bg-ink" />
              )}
            </span>
            <span
              className={clsx(
                "py-1.5 text-sm",
                index === current ? "font-bold" : index < current ? "text-ink" : "text-muted",
              )}
            >
              {TRACK_LABELS[stage][locale]}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}
