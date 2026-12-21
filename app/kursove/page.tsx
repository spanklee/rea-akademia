import type { Metadata } from "next";
import { Courses } from "@/components/site/Courses";
import { SiteShell } from "@/components/site/SiteShell";

export const metadata: Metadata = {
  title: "Курсове — Рея",
  description: "Курсове по математика и български език за 2–7 клас — групови, индивидуални и летни.",
};

export default function Page() {
  return (
    <SiteShell active="/kursove">
      <Courses />
    </SiteShell>
  );
}
