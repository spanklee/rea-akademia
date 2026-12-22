"use client";

import { useEffect, useState } from "react";
import { IS_PREVIEW } from "@/lib/paths";

// Проверява дали статичен файл съществува (HEAD заявка), преди да покажем връзка към него.
// Така липсващ образец/материал не води до счупен линк.

type State = "checking" | "ok" | "missing";
const cache = new Map<string, State>();

export function useAssetAvailable(url: string): State {
  // В статичния преглед файловете не се публикуват — без заявки (и без 404 в конзолата).
  const skip = IS_PREVIEW || url === "about:blank";
  const [result, setResult] = useState<{ url: string; state: State } | null>(null);

  useEffect(() => {
    if (skip || cache.has(url)) return;
    let alive = true;
    const ctrl = new AbortController();
    fetch(url, { method: "HEAD", signal: ctrl.signal, cache: "no-store" })
      .then((r) => {
        const ct = r.headers.get("content-type") ?? "";
        // Някои хостинги връщат 200 с HTML страница за липсващ файл — тогава го смятаме за липсващ.
        const state: State = r.ok && !ct.includes("text/html") ? "ok" : "missing";
        cache.set(url, state);
        if (alive) setResult({ url, state });
      })
      .catch(() => {
        cache.set(url, "missing");
        if (alive) setResult({ url, state: "missing" });
      });
    return () => {
      alive = false;
      ctrl.abort();
    };
  }, [url, skip]);

  if (skip) return "missing";
  return cache.get(url) ?? (result?.url === url ? result.state : "checking");
}
