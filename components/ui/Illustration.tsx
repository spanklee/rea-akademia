import type { IllustrationName } from "@/types";
import { asset } from "@/lib/paths";
import { cn } from "@/lib/format";

// Нормализирани SVG илюстрации, извлечени от „Реа Сайт.pdf“ (public/brand).
export function Illustration({ name, className, alt = "" }: { name: IllustrationName; className?: string; alt?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={asset(`brand/${name}.svg`)} alt={alt} aria-hidden={alt ? undefined : true} className={cn("select-none", className)} draggable={false} />
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={asset("brand/logo-mark.svg")} alt="" aria-hidden className="h-9 w-auto" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={asset("brand/logo-word.svg")} alt="Рея" className="h-6 w-auto" />
    </span>
  );
}
