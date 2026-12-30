import type { ReactNode } from "react";
import { cn } from "@/lib/format";

// Авторски SVG акценти „тетрадка на математик“: ръчно начертани оси, геометрия и меки „петна“.
// Без външни изображения — само вектори в currentColor, така че следват дневния/вечерния/контрастния режим.
// Всички са декоративни (aria-hidden) и не се печатат (.no-print).

type ArtProps = { className?: string };

/** Меко градиентно петно с нисък контраст — фон зад картите. */
export function InkBlob({ className, tone = "violet" }: ArtProps & { tone?: "violet" | "lime" | "mint" }) {
  const c = tone === "lime" ? "var(--color-lime)" : tone === "mint" ? "var(--color-mint)" : "var(--color-lavender)";
  return (
    <svg viewBox="0 0 200 160" className={cn("pointer-events-none", className)} aria-hidden>
      <defs>
        <radialGradient id={`blob-${tone}`} cx="45%" cy="45%" r="60%">
          <stop offset="0%" stopColor={c} stopOpacity="0.55" />
          <stop offset="100%" stopColor={c} stopOpacity="0" />
        </radialGradient>
      </defs>
      <path d="M38 34C70 6 132 8 162 40c28 30 24 78-8 98-34 22-92 20-122-6C2 106 8 60 38 34z" fill={`url(#blob-${tone})`} />
    </svg>
  );
}

/** Координатни оси с парабола и точки — „начертани на ръка“ (леко неравни линии). */
export function SketchAxes({ className }: ArtProps) {
  return (
    <svg viewBox="0 0 220 160" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" className={cn("pointer-events-none", className)} aria-hidden>
      <path d="M14 122c48 .6 120-.8 196 .4" strokeWidth="1.6" />
      <path d="M203 117.5l7 4.9-7.2 4.6" strokeWidth="1.6" />
      <path d="M40 150c-.5-38 .6-92-.3-138" strokeWidth="1.6" />
      <path d="M35.2 19.4l4.6-7.6 4.8 7.4" strokeWidth="1.6" />
      {[64, 88, 112, 136, 160, 184].map((x) => (
        <path key={x} d={`M${x} 119.2v5.6`} strokeWidth="1.2" />
      ))}
      {[98, 74, 50].map((y) => (
        <path key={y} d={`M37.2 ${y}h5.6`} strokeWidth="1.2" />
      ))}
      <path d="M58 30c14 40 30 84 54 88 26 3 44-46 64-90" strokeWidth="2" strokeDasharray="0 0" />
      <circle cx="112" cy="118" r="3.2" fill="currentColor" stroke="none" />
      <circle cx="76" cy="78" r="2.6" fill="currentColor" stroke="none" opacity=".7" />
      <path d="M150 34c6-4 14-4 19 1" strokeWidth="1.2" opacity=".7" />
      <text x="196" y="140" fontSize="11" fontStyle="italic" fill="currentColor" stroke="none" fontFamily="var(--font-serif, serif)">x</text>
      <text x="24" y="20" fontSize="11" fontStyle="italic" fill="currentColor" stroke="none" fontFamily="var(--font-serif, serif)">y</text>
    </svg>
  );
}

/** Триъгълник с означени равни страни, ъгъл и дъга на пергел. */
export function SketchGeometry({ className }: ArtProps) {
  return (
    <svg viewBox="0 0 200 160" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" className={cn("pointer-events-none", className)} aria-hidden>
      <path d="M30 132c42-.8 98 .4 140-.6L101 26.4 29.6 131.6" strokeWidth="1.8" />
      <path d="M58 80l9 4M62 75l9 4" strokeWidth="1.4" />
      <path d="M131 75l-9 4M135 80l-9 4" strokeWidth="1.4" />
      <path d="M50 132c0-8 4-15 10-19" strokeWidth="1.3" />
      <path d="M101 26.4v105.4" strokeWidth="1.1" strokeDasharray="3 5" opacity=".7" />
      <path d="M101 122h9v10" strokeWidth="1.1" opacity=".7" />
      <path d="M20 46c18-26 52-36 80-30" strokeWidth="1.1" opacity=".55" strokeDasharray="2 4" />
      <circle cx="101" cy="26.4" r="2.6" fill="currentColor" stroke="none" />
      <text x="96" y="16" fontSize="11" fontStyle="italic" fill="currentColor" stroke="none" fontFamily="var(--font-serif, serif)">C</text>
      <text x="16" y="146" fontSize="11" fontStyle="italic" fill="currentColor" stroke="none" fontFamily="var(--font-serif, serif)">A</text>
      <text x="174" y="146" fontSize="11" fontStyle="italic" fill="currentColor" stroke="none" fontFamily="var(--font-serif, serif)">B</text>
    </svg>
  );
}

/** Малки формули/знаци, разпилени като бележки в полето. */
export function SketchMarginalia({ className }: ArtProps) {
  return (
    <svg viewBox="0 0 160 120" fill="none" stroke="currentColor" strokeLinecap="round" className={cn("pointer-events-none", className)} aria-hidden>
      <text x="8" y="30" fontSize="16" fontStyle="italic" fill="currentColor" stroke="none" fontFamily="var(--font-serif, serif)">a² + b² = c²</text>
      <path d="M10 40c30 3 70 2 104-1" strokeWidth="1.2" opacity=".6" />
      <text x="40" y="80" fontSize="20" fill="currentColor" stroke="none" fontFamily="var(--font-serif, serif)">π ≈ 3,14</text>
      <path d="M128 92c8-6 18-6 24 2-6 8-16 8-24-2z" strokeWidth="1.2" opacity=".6" />
      <path d="M14 104l10-10M14 94l10 10" strokeWidth="1.3" opacity=".6" />
    </svg>
  );
}

export type ArtKind = "axes" | "geometry" | "marginalia";

/** Декоративен фон за карта: петно + скица в ъгъла. Поставя се вътре в relative/overflow-hidden контейнер. */
export function CardArt({ kind = "axes", className, tone = "violet" }: { kind?: ArtKind; className?: string; tone?: "violet" | "lime" | "mint" }) {
  const Sketch = kind === "geometry" ? SketchGeometry : kind === "marginalia" ? SketchMarginalia : SketchAxes;
  return (
    <span aria-hidden className={cn("no-print pointer-events-none absolute inset-y-0 right-0 hidden w-64 sm:block", className)}>
      <InkBlob tone={tone} className="absolute -right-10 -top-8 w-64" />
      <Sketch className="absolute bottom-2 right-3 w-40 text-violet opacity-[0.16]" />
    </span>
  );
}

/** Празно състояние с илюстрация — вместо „стерилен“ ред текст. */
export function EmptyState({ art = "axes", title, children, action }: { art?: ArtKind; title: string; children?: ReactNode; action?: ReactNode }) {
  const Sketch = art === "geometry" ? SketchGeometry : art === "marginalia" ? SketchMarginalia : SketchAxes;
  return (
    <div className="pattern-grid relative flex flex-col items-center overflow-hidden rounded-2xl px-6 py-8 text-center surface-flat">
      <InkBlob tone="lime" className="absolute -left-12 -top-10 w-56 opacity-70" />
      <Sketch className="relative w-32 text-violet opacity-60" />
      <p className="relative mt-3 font-semibold text-ink">{title}</p>
      {children && <p className="relative mt-1 max-w-md text-[15px] text-ink-3">{children}</p>}
      {action && <div className="relative mt-4">{action}</div>}
    </div>
  );
}
