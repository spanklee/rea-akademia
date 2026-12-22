"use client";

import { useState } from "react";
import type { IllustrationName } from "@/types";
import { asset } from "@/lib/paths";
import { cn } from "@/lib/format";

// Нормализирани SVG илюстрации, извлечени от „Реа Сайт.pdf“ (public/brand).
// Ако файлът липсва или не се зареди, показваме неутрална геометрична композиция вместо счупено изображение.

function FallbackShape({ className, label }: { className?: string; label?: string }) {
  return (
    <svg viewBox="0 0 120 120" className={className} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <circle cx="60" cy="60" r="44" fill="var(--color-lavender-soft)" />
      <circle cx="60" cy="60" r="28" fill="none" stroke="var(--color-violet)" strokeWidth="2" />
      <path d="M32 84 L60 28 L88 84 Z" fill="none" stroke="var(--color-violet)" strokeWidth="2" strokeLinejoin="round" />
      <circle cx="60" cy="28" r="5" fill="var(--color-lime)" />
    </svg>
  );
}

export function Illustration({ name, className, alt = "" }: { name: IllustrationName; className?: string; alt?: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) return <FallbackShape className={className} label={alt || undefined} />;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={asset(`brand/${name}.svg`)}
      alt={alt}
      aria-hidden={alt ? undefined : true}
      className={cn("illustration select-none", className)}
      draggable={false}
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
    />
  );
}

export function Logo({ className }: { className?: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <span className={cn("inline-flex items-center gap-2 font-serif text-2xl font-semibold text-ink", className)}>
        <FallbackShape className="h-9 w-9" />
        Рея
      </span>
    );
  }
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={asset("brand/logo-mark.svg")} alt="" aria-hidden className="h-9 w-auto" onError={() => setFailed(true)} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={asset("brand/logo-word.svg")} alt="Рея" className="logo-word h-6 w-auto" onError={() => setFailed(true)} />
    </span>
  );
}
