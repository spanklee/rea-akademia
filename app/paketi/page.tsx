import type { Metadata } from "next";
import { Packages } from "@/components/site/Packages";
import { SiteShell } from "@/components/site/SiteShell";

export const metadata: Metadata = {
  title: "Пакети и абонаменти — Рея",
  description: "Сравнение на груповите курсове, индивидуалните уроци и летните курсове и калкулатор за пакети пробни изпити.",
};

export default function Page() {
  return (
    <SiteShell active="/paketi">
      <Packages />
    </SiteShell>
  );
}
