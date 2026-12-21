import type { Metadata } from "next";
import { FutureSubjects } from "@/components/site/FutureSubjects";
import { SiteShell } from "@/components/site/SiteShell";

export const metadata: Metadata = {
  title: "Скоро — Рея",
  description: "Информатика, роботика, изкуствен интелект и чужди езици — оставете имейл за старта.",
};

export default function Page() {
  return (
    <SiteShell active="/skoro">
      <FutureSubjects />
    </SiteShell>
  );
}
