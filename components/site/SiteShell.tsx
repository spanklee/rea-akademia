import type { ReactNode } from "react";
import type { Route } from "@/lib/paths";
import { Footer } from "./Footer";
import { NotifyModal } from "./FutureSubjects";
import { Header } from "./Header";

// Обща обвивка на всяка публична страница: хедър с активен маршрут, съдържание, футър
// и глобалния модал „Уведоми ме при старт“.
export function SiteShell({ active, children }: { active: Route; children: ReactNode }) {
  return (
    <>
      <a
        href="#main"
        className="sr-only z-[90] rounded-full bg-violet px-4 py-2 font-semibold text-on-violet focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Към съдържанието
      </a>
      <div id="top" />
      <Header active={active} />
      <main id="main">{children}</main>
      <Footer />
      <NotifyModal />
    </>
  );
}
