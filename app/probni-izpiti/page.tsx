import type { Metadata } from "next";
import { MockExams } from "@/components/site/MockExams";
import { SiteShell } from "@/components/site/SiteShell";

export const metadata: Metadata = {
  title: "Пробни изпити — Рея",
  description: "Пробни изпити по математика за 4 и 7 клас — график по месеци, формат и такси.",
};

export default function Page() {
  return (
    <SiteShell active="/probni-izpiti">
      <MockExams />
    </SiteShell>
  );
}
