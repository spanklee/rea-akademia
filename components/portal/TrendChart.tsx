"use client";

import { useEffect, useRef, useState } from "react";
import { formatDate } from "@/lib/format";

// Лека SVG тренд графика без външни библиотеки.
// Рисува се в реалната ширина на контейнера (ResizeObserver), за да не се разтяга текстът.

export interface TrendPoint {
  date: string; // YYYY-MM-DD
  value: number;
  label?: string;
}

export function TrendChart({
  points,
  min,
  max,
  title,
  unit = "",
  color = "#5354a3",
  ticks,
  format = (v: number) => String(v),
}: {
  points: TrendPoint[];
  min: number;
  max: number;
  title: string;
  unit?: string;
  color?: string;
  ticks: number[];
  format?: (v: number) => string;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(560);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => e && setW(Math.max(260, Math.round(e.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const h = 190;
  const pad = { l: 34, r: 16, t: 18, b: 30 };
  const iw = w - pad.l - pad.r;
  const ih = h - pad.t - pad.b;
  const x = (i: number) => pad.l + (points.length <= 1 ? iw / 2 : (i / (points.length - 1)) * iw);
  const y = (v: number) => pad.t + ih - ((v - min) / (max - min)) * ih;

  const line = points.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(p.value).toFixed(1)}`).join("");
  const area = points.length > 1 ? `${line}L${x(points.length - 1).toFixed(1)} ${pad.t + ih}L${x(0).toFixed(1)} ${pad.t + ih}Z` : "";
  const first = points[0];
  const last = points[points.length - 1];
  const delta = first && last && points.length > 1 ? last.value - first.value : null;
  const summary = last
    ? `${title}: ${points.length} стойности, последна ${format(last.value)}${unit}${delta != null ? `, промяна ${delta >= 0 ? "+" : ""}${format(delta)}${unit} спрямо първата` : ""}.`
    : `${title}: няма данни.`;

  return (
    <figure ref={box} className="w-full">
      <figcaption className="mb-1 flex flex-wrap items-baseline justify-between gap-2">
        <span className="text-sm font-semibold text-ink">{title}</span>
        {delta != null && (
          <span className={`num text-sm font-bold ${delta >= 0 ? "text-ok" : "text-danger"}`}>
            {delta >= 0 ? "▲ +" : "▼ "}
            {format(delta)}
            {unit}
          </span>
        )}
      </figcaption>
      {points.length === 0 ? (
        <p className="rounded-2xl bg-paper p-6 text-sm text-ink-3">Още няма данни за графика.</p>
      ) : (
        <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} role="img" aria-label={summary} className="block max-w-full">
          {ticks.map((t) => (
            <g key={t}>
              <line x1={pad.l} x2={w - pad.r} y1={y(t)} y2={y(t)} stroke="#dfe3ee" strokeDasharray={t === min ? undefined : "3 4"} />
              <text x={pad.l - 8} y={y(t) + 4} textAnchor="end" fontSize="11" fill="#46496f" className="num">
                {format(t)}
              </text>
            </g>
          ))}
          {area && <path d={area} fill={color} opacity={0.1} />}
          <path d={line} fill="none" stroke={color} strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" />
          {points.map((p, i) => (
            <circle key={`${p.date}-${i}`} cx={x(i)} cy={y(p.value)} r={i === points.length - 1 ? 5 : 3.5} fill={i === points.length - 1 ? color : "#fff"} stroke={color} strokeWidth={2}>
              <title>{`${formatDate(p.date)}: ${format(p.value)}${unit}${p.label ? ` — ${p.label}` : ""}`}</title>
            </circle>
          ))}
          {last && (
            <text x={Math.min(x(points.length - 1), w - pad.r - 4)} y={y(last.value) - 10} textAnchor="end" fontSize="12" fontWeight="700" fill={color} className="num">
              {format(last.value)}
              {unit}
            </text>
          )}
          {first && (
            <text x={x(0)} y={h - 8} fontSize="11" fill="#46496f" textAnchor={points.length > 1 ? "start" : "middle"}>
              {formatDate(first.date)}
            </text>
          )}
          {last && points.length > 1 && (
            <text x={x(points.length - 1)} y={h - 8} fontSize="11" fill="#46496f" textAnchor="end">
              {formatDate(last.date)}
            </text>
          )}
        </svg>
      )}
    </figure>
  );
}
