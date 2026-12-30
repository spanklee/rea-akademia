import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/format";
import { LockIcon } from "./Affordance";

type Variant = "primary" | "secondary" | "ghost" | "lime" | "danger" | "success" | "locked";
type Size = "md" | "sm" | "lg";

const base =
  "inline-flex items-center justify-center gap-2 rounded-full font-semibold select-none focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-(--focus-ring) disabled:pointer-events-none";
// Йерархия: основно (плътно + кант) · вторично (чист контур) · тихо (ghost) · заключено (пунктир + катинар).
const variants: Record<Variant, string> = {
  primary: "btn-tactile bg-violet text-on-violet disabled:bg-lilac disabled:text-ink-3 disabled:shadow-none",
  lime: "btn-tactile bg-lime text-on-lime [--edge:var(--color-lime-edge)] disabled:bg-lilac disabled:text-ink-3 disabled:shadow-none",
  success: "btn-tactile bg-ok text-on-ok [--edge:var(--color-ok-edge)] disabled:opacity-60",
  secondary:
    "bg-card text-violet-deep ring-[1.5px] ring-violet/45 transition-[background-color,box-shadow,transform] duration-150 hover:bg-lilac hover:ring-violet active:translate-y-px disabled:opacity-55",
  ghost: "text-violet-deep underline-offset-4 transition-colors hover:bg-lilac active:translate-y-px disabled:opacity-55",
  danger: "bg-card text-danger ring-[1.5px] ring-danger/40 transition-colors hover:bg-overdue-soft active:translate-y-px disabled:opacity-55",
  locked: "pill-unavailable !min-h-0 bg-transparent",
};
const sizes: Record<Size, string> = {
  sm: "min-h-9 px-4 text-sm",
  md: "min-h-11 px-5 text-[15px]",
  lg: "min-h-13 px-7 text-base",
};

export function Button({
  variant = "primary",
  size = "md",
  className,
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: Size; children: ReactNode }) {
  if (variant === "locked") {
    // Заключено действие: не прилича на бутон и не се натиска, но е обяснено с текст.
    return (
      <span className={cn(base, variants.locked, sizes[size], className)} aria-disabled="true" title={rest.title}>
        <LockIcon />
        {children}
      </span>
    );
  }
  return (
    <button type="button" className={cn(base, variants[variant], sizes[size], className)} {...rest}>
      {children}
    </button>
  );
}

export function ButtonLink({
  variant = "primary",
  size = "md",
  className,
  children,
  ...rest
}: AnchorHTMLAttributes<HTMLAnchorElement> & { variant?: Variant; size?: Size; children: ReactNode }) {
  return (
    <a className={cn(base, variants[variant], sizes[size], className)} {...rest}>
      {children}
    </a>
  );
}
