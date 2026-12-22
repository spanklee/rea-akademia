"use client";

import { useSyncExternalStore } from "react";

// Безопасно четене на браузърни стойности без setState в effect (React Compiler-съвместимо).
// На сървъра/при статичния експорт връща serverValue; в браузъра — реалната стойност.

const noop = () => () => {};

/** true след хидратация в браузъра, false на сървъра. */
export function useIsClient(): boolean {
  return useSyncExternalStore(noop, () => true, () => false);
}

/** Следи CSS media query (напр. „(prefers-reduced-motion: reduce)“). */
export function useMediaQuery(query: string, serverValue = false): boolean {
  return useSyncExternalStore(
    (cb) => {
      const mq = window.matchMedia(query);
      mq.addEventListener("change", cb);
      return () => mq.removeEventListener("change", cb);
    },
    () => window.matchMedia(query).matches,
    () => serverValue,
  );
}

/** Стойност, изчислена веднъж в браузъра (напр. наличие на WebGL); на сървъра — serverValue. */
export function useClientValue<T>(compute: () => T, serverValue: T): T {
  return useSyncExternalStore(noop, () => cached(compute), () => serverValue);
}

const memo = new Map<() => unknown, unknown>();
function cached<T>(fn: () => T): T {
  if (!memo.has(fn)) memo.set(fn, fn());
  return memo.get(fn) as T;
}
