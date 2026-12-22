// Визуални режими на сайта. Стойността се пази в localStorage и се прилага
// към <html data-mode="…"> още преди хидратация (виж MODE_BOOT_SCRIPT в app/layout.tsx).

export type VisualMode = "day" | "evening" | "contrast";

export const MODES: { id: VisualMode; label: string; hint: string }[] = [
  { id: "day", label: "Дневен кабинет", hint: "Светла хартия и меки сенки" },
  { id: "evening", label: "Вечерен фокус", hint: "Тъмен фон с нисък блясък" },
  { id: "contrast", label: "Висок контраст", hint: "Максимална четимост, без сенки" },
];

export const MODE_KEY = "rea:mode";

/** Изпълнява се синхронно в <head>, за да няма премигване при зареждане. */
export const MODE_BOOT_SCRIPT = `(function(){try{var m=localStorage.getItem("${MODE_KEY}");if(!m&&window.matchMedia&&matchMedia("(prefers-contrast: more)").matches)m="contrast";if(m==="evening"||m==="contrast")document.documentElement.setAttribute("data-mode",m);}catch(e){}})();`;

export function applyMode(mode: VisualMode) {
  const root = document.documentElement;
  if (mode === "day") root.removeAttribute("data-mode");
  else root.setAttribute("data-mode", mode);
  try {
    window.localStorage.setItem(MODE_KEY, mode);
  } catch {
    /* без постоянно съхранение */
  }
  window.dispatchEvent(new CustomEvent("rea:mode", { detail: mode }));
}

export function currentMode(): VisualMode {
  const m = document.documentElement.getAttribute("data-mode");
  return m === "evening" || m === "contrast" ? m : "day";
}
