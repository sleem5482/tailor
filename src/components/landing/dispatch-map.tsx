"use client";

import clsx from "clsx";
import { useCallback, useEffect, useRef, useState } from "react";
import { useI18n } from "@/components/providers";

const WIDTH = 600;
const HEIGHT = 470;
const CX = 275;
const CY = 235;
const PX_PER_KM = 66;
const MIN = 0.5;
const MAX = 4;

/** Example workshops, placed by distance (km) and bearing (degrees, clockwise from east). */
const TAILORS = [
  { en: "Am Hassan", ar: "عم حسن", km: 0.9, deg: -52 },
  { en: "Nile Stitch", ar: "غرزة النيل", km: 1.4, deg: 138 },
  { en: "El Sayed", ar: "السيد", km: 1.9, deg: 36 },
  { en: "Rania Atelier", ar: "أتيليه رانيا", km: 2.6, deg: -128 },
  { en: "Karim", ar: "كريم", km: 3.4, deg: -24 },
].map((tailor) => {
  const rad = (tailor.deg * Math.PI) / 180;
  return { ...tailor, x: CX + Math.cos(rad) * tailor.km * PX_PER_KM, y: CY + Math.sin(rad) * tailor.km * PX_PER_KM };
});

/** The hero: pull the measuring tape and see which workshops fall within reach. */
export function DispatchMap() {
  const { locale, t } = useI18n();
  const [radius, setRadius] = useState(MIN);
  const frame = useRef(0);
  const svg = useRef<SVGSVGElement>(null);

  const stop = useCallback(() => cancelAnimationFrame(frame.current), []);

  // One orchestrated moment: the tape unrolls when the page opens.
  useEffect(() => {
    const duration = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 1 : 1800;
    const start = performance.now() + 250;
    const step = (now: number) => {
      const p = Math.min(Math.max((now - start) / duration, 0), 1);
      setRadius(MIN + (2.1 - MIN) * (1 - (1 - p) ** 3));
      if (p < 1) frame.current = requestAnimationFrame(step);
    };
    frame.current = requestAnimationFrame(step);
    return stop;
  }, [stop]);

  const pull = (event: React.PointerEvent) => {
    const matrix = svg.current?.getScreenCTM();
    if (!matrix) return;
    stop();
    const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
    const km = Math.hypot(point.x - CX, point.y - CY) / PX_PER_KM;
    setRadius(Math.min(MAX, Math.max(MIN, km)));
  };

  const r = radius * PX_PER_KM;
  const within = TAILORS.filter((tailor) => tailor.km <= radius);
  const km = radius.toFixed(1);

  return (
    <figure className="w-full">
      <div className="overflow-hidden rounded-[28px] border border-white/15 bg-white/[0.03]">
        <svg
          ref={svg}
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          className="block w-full touch-pan-y select-none"
          direction="ltr"
          aria-hidden
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            pull(e);
          }}
          onPointerMove={(e) => e.currentTarget.hasPointerCapture(e.pointerId) && pull(e)}
        >
          {/* chalk-drawn streets and the river */}
          <path d="M70-20C110 90 40 170 68 260s52 130 28 230" fill="none" stroke="#7f9cff" strokeOpacity="0.22" strokeWidth="46" />
          <g fill="none" stroke="#dfe6ff" strokeOpacity="0.2" strokeWidth="1.6" strokeLinecap="round">
            <path d="M100 96 610 38M96 190 610 150M92 330 610 372M110 426 610 448" />
            <path d="M178-10 146 480M282-10 306 480M408-10 380 480M512-10 540 480" />
            <path d="M120 40 330 250 590 300" strokeDasharray="7 7" />
          </g>
          <text x="52" y="250" fill="#dfe6ff" fillOpacity="0.55" fontSize="15" textAnchor="middle" transform="rotate(-84 52 250)">
            {t("Nile", "النيل")}
          </text>

          {/* search radius, drawn in tailor's chalk */}
          <circle cx={CX} cy={CY} r={r} fill="#ffc62b" fillOpacity="0.08" stroke="#fff" strokeOpacity="0.85" strokeWidth="2.2" strokeDasharray="10 8" strokeLinecap="round" />

          {/* the measuring tape */}
          <g>
            <rect x={CX} y={CY - 11} width={r} height="22" fill="#ffc62b" />
            {Array.from({ length: Math.floor(radius * 10) + 1 }, (_, i) => (
              <line
                key={i}
                x1={CX + (i * PX_PER_KM) / 10}
                x2={CX + (i * PX_PER_KM) / 10}
                y1={CY - 11}
                y2={CY - 11 + (i % 10 === 0 ? 11 : i % 5 === 0 ? 8 : 4.5)}
                stroke="#201800"
                strokeWidth={i % 10 === 0 ? 1.6 : 0.9}
              />
            ))}
            {Array.from({ length: Math.floor(radius) }, (_, i) => (
              <text key={i} x={CX + (i + 1) * PX_PER_KM} y={CY + 8} fontSize="11" fontWeight="700" textAnchor="middle" fill="#201800">
                {i + 1}
              </text>
            ))}
            <g transform={`translate(${CX + r} ${CY})`} className="cursor-grab">
              <rect x="-4" y="-17" width="10" height="34" rx="2" fill="#c9d0e8" />
              <circle r="24" fill="transparent" />
              <circle cx="15" r="11" fill="#fff" />
              <path d="m12-4-4 4 4 4M18-4l4 4-4 4" fill="none" stroke="#17224f" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </g>
          </g>

          {/* you */}
          <circle cx={CX} cy={CY} r="17" fill="#fff" />
          <circle cx={CX} cy={CY} r="8" fill="#bc2455" />
          <text x={CX} y={CY + 38} fill="#fff" fontSize="14" fontWeight="600" textAnchor="middle" className="max-sm:text-[22px]">
            {t("You", "أنت")}
          </text>

          {/* workshops as dressmaker's pins */}
          {TAILORS.map((tailor) => {
            const near = tailor.km <= radius;
            return (
              <g key={tailor.en} transform={`translate(${tailor.x} ${tailor.y})`} opacity={near ? 1 : 0.45}>
                <path d="M0 0v-24" stroke="#e8ecff" strokeWidth="2" strokeLinecap="round" />
                <circle cy="-31" r={near ? 11 : 8} fill={near ? "#ffc62b" : "#9aa7de"} style={{ transition: "r .25s" }} />
                <circle cx="-3" cy="-34" r="2.6" fill="#fff" fillOpacity="0.75" />
                <ellipse rx="6" ry="2" fill="#000" fillOpacity="0.3" />
                <text y="19" fill="#fff" fontSize="13.5" fontWeight={near ? 700 : 500} textAnchor="middle" className="max-sm:text-[21px]">
                  {tailor[locale]}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <figcaption className="mt-4">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <p aria-live="polite" className="font-display text-lg font-semibold">
            {locale === "ar"
              ? `${within.length} من الترزية على بعد ${km} كم`
              : `${within.length} ${within.length === 1 ? "tailor" : "tailors"} within ${km} km`}
          </p>
          <p className="text-sm text-white/65">{t("Example neighbourhood. Pull the tape.", "مثال توضيحي. اسحب المازورة.")}</p>
        </div>
        <input
          type="range"
          min={MIN}
          max={MAX}
          step={0.1}
          value={radius}
          onChange={(e) => {
            stop();
            setRadius(Number(e.target.value));
          }}
          aria-label={t("Search distance in kilometres", "مسافة البحث بالكيلومتر")}
          className={clsx("mt-2 w-full")}
        />
      </figcaption>
    </figure>
  );
}
