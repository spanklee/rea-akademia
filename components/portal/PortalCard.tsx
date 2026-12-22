import type { ReactNode } from "react";
import { cn } from "@/lib/format";

export function PortalCard({ title, children, className, action }: { title: string; children: ReactNode; className?: string; action?: ReactNode }) {
  return (
    // Фон по подразбиране bg-card, освен ако className не подава собствен фон.
    <section className={cn("rounded-3xl p-5 shadow-soft ring-1 ring-ink/8 sm:p-6", !/(^|\s)bg-/.test(className ?? "") && "bg-card", className)}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-bold text-ink">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}
