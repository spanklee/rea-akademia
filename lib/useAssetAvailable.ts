"use client";

import { useEffect, useState } from "react";
import { IS_PREVIEW } from "@/lib/paths";

// Проверява дали статичен файл съществува (HEAD заявка), преди да покажем връзка към него.
// Така липсващ образец в public/dokumenti/ не води до счупен линк.

type State = "checking" | "ok" | "missing";
const cache = new Map<string, State>();

export function useAssetAvailable(url: string): State {
  // В статичния преглед образците не се публикуват — не правим излишни заявки (и 404 в конзолата).
  const skip = IS_PREVIEW || url === "about:blank";
  const [state, setState] = useState<State>(() => (skip ? "missing" : (cache.get(url) ?? "checking")));
  useEffect(() => {
    if (skip) return;
    const known = cache.get(url);
    if (known && known !== "checking") {
      setState(known);
      return;
    }
    let alive = true;
    const ctrl = new AbortController();
    fetch(url, { method: "HEAD", signal: ctrl.signal, cache: "no-store" })
      .then((r) => {
        const ct = r.headers.get("content-type") ?? "";
        // Някои хостинги връщат 200 с HTML страница за липсващ файл — тогава го смятаме за липсващ.
        const ok = r.ok && !ct.includes("text/html");
        cache.set(url, ok ? "ok" : "missing");
        if (alive) setState(ok ? "ok" : "missing");
      })
      .catch(() => {
        cache.set(url, "missing");
        if (alive) setState("missing");
      });
    return () => {
      alive = false;
      ctrl.abort();
    };
  }, [url, skip]);
  return state;
}
