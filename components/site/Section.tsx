import type { ReactNode } from "react";
import { cn } from "@/lib/format";
import { enrollHref } from "@/lib/paths";

export function Section({
  id,
  title,
  lead,
  children,
  className,
  tone = "paper",
  aside,
  level = 2,
}: {
  id: string;
  title: string;
  lead?: ReactNode;
  children: ReactNode;
  className?: string;
  tone?: "paper" | "white" | "lilac" | "mint";
  aside?: ReactNode;
  /** 1 — заглавие на страница (h1); 2 — подсекция (h2). */
  level?: 1 | 2;
}) {
  const bg = { paper: "bg-paper", white: "bg-white", lilac: "bg-lilac", mint: "bg-mint-soft" }[tone];
  const H = level === 1 ? "h1" : "h2";
  return (
    <section id={id} aria-labelledby={`${id}-title`} className={cn("relative", level === 1 ? "pb-16 pt-10 sm:pb-24 sm:pt-14" : "py-16 sm:py-24", bg, className)}>
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-2xl">
            <H
              id={`${id}-title`}
              className={cn("font-bold leading-[1.06] text-ink", level === 1 ? "text-[clamp(2rem,4vw,3.1rem)]" : "text-[clamp(1.75rem,3.2vw,2.6rem)]")}
            >
              {title}
            </H>
            {lead && <p className="mt-3 text-[17px] leading-relaxed text-muted">{lead}</p>}
          </div>
          {aside}
        </div>
        {children}
      </div>
    </section>
  );
}

/** Отваря страницата за записване с предварително попълнен код (и пакет за пробни изпити). */
export function startEnrollment(code: string, pack?: number) {
  window.location.assign(enrollHref(code, pack));
}

export const NOTIFY_EVENT = "rea:notify";
export function openNotify(subjectId: string) {
  window.dispatchEvent(new CustomEvent(NOTIFY_EVENT, { detail: subjectId }));
}
