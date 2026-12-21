import type { Metadata } from "next";
import { Enrollment } from "@/components/enroll/Enrollment";
import { SiteShell } from "@/components/site/SiteShell";

export const metadata: Metadata = {
  title: "Записване — Рея",
  description: "Записване в три стъпки: код на курса, плащане с банков превод или карта и документи.",
};

export default function Page() {
  return (
    <SiteShell active="/zapisvane">
      <Enrollment />
    </SiteShell>
  );
}
