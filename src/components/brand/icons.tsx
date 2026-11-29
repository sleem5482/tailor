import clsx from "clsx";
import type { ServiceType } from "@/lib/types";

/** A four-hole sewing button, threaded in a cross. */
export function Logo({ className, wordmark = true }: { className?: string; wordmark?: boolean }) {
  return (
    <span className={clsx("inline-flex items-center gap-2.5", className)} dir="ltr">
      <svg viewBox="0 0 40 40" className="size-9" aria-hidden>
        <circle cx="20" cy="20" r="19" fill="#ffc62b" />
        <circle cx="20" cy="20" r="13.5" fill="none" stroke="#201800" strokeOpacity="0.22" strokeWidth="2" />
        <path d="M15 15 L25 25 M25 15 L15 25" stroke="#bc2455" strokeWidth="3" strokeLinecap="round" />
        {[
          [15, 15],
          [25, 15],
          [15, 25],
          [25, 25],
        ].map(([x, y]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r="2.6" fill="#17224f" />
        ))}
      </svg>
      <span className={clsx("font-display text-lg font-bold tracking-tight", !wordmark && "sr-only")}>TailorEG</span>
    </span>
  );
}

const GARMENTS: Record<string, string> = {
  shirt:
    "M11 5 6 8 3 14l4.5 2L9 13.5V27h14V13.5l1.500 2.5L29 14l-3-6-5-3c-1 3-3 4-5 4s-4-1-5-4ZM16 9v18",
  trousers: "M9 4h14l2 24h-6l-3-15-3 15H7ZM9 8h14",
  jeans: "M9 4h14l2 24h-6l-3-15-3 15H7ZM9 8h14M9 8c.5 3.500 3.500 3.500 4 0M19 8c.5 3.500 3.500 3.500 4 0",
  dress: "M12 3v5l2 5-7 15h18l-7-15 2-5V3M12 8c2 2.500 6 2.500 8 0M14 13h4",
  skirt: "M11 6h10l5 21H6ZM11 10h10M13.500 10 11 27M18.500 10 21 27",
  jacket: "M11 4 5 8 3 26h5l1-11v13h14V15l1 11h5L27 8l-6-4-5 10ZM16 14v14",
  suit: "M11 4 6 7 4 28h24L26 7l-5-3-5 12ZM16 16v12M14.500 5h3L17 8l1 5-2 3-2-3 1-5Z",
  galabeya: "M12 4 6 8 3 17l4 1.500L9.500 14 8 29h16l-1.500-15 2.500 4.500 4-1.500-3-9-6-4c-1.500 2.500-6.500 2.500-8 0ZM16 6v9",
  abaya: "M12 4 6 9 3 22l6-1-1 8h16l-1-8 6 1-3-13-6-5-4 7ZM16 11v18",
  other: "M25 5 9 21l-3 6 6-3L28 8a2.100 2.100 0 0 0-3-3ZM22.500 9.500l2-2M6 12c4-6 9 1 5 4",
};

const SERVICE_PATHS: Record<ServiceType, string> = {
  alteration:
    "M9 11a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7ZM9 28a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7ZM11.500 10 27 24M11.500 22 27 8",
  repair: "M27 5 8 24l-3 3M23.500 8.500l2-2M12 8C6 3 2 12 9 14s13 0 14 6-5 10-9 6",
  ironing: "M4 24h25v-4c0-6-5-10-12-10h-6M4 24c1-5 5-8 10-8h14.500M11 10V6h9M9 28h1M16 28h1M23 28h1",
};

function Glyph({ d, className }: { d: string; className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={clsx("size-7", className)}
      aria-hidden
    >
      <path d={d} />
    </svg>
  );
}

export const GarmentIcon = ({ type, className }: { type: string; className?: string }) => (
  <Glyph d={GARMENTS[type.toLowerCase()] ?? GARMENTS.other} className={className} />
);

export const ServiceIcon = ({ type, className }: { type: ServiceType; className?: string }) => (
  <Glyph d={SERVICE_PATHS[type] ?? GARMENTS.other} className={className} />
);
