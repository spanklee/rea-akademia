import type { Metadata } from "next";
import { Portal } from "@/components/portal/Portal";

export const metadata: Metadata = {
  title: "Дневник — Рея",
  description: "Електронен дневник на образователни услуги „Рея“: оценки, присъствия, пробни изпити и заявки.",
};

export default function PortalPage() {
  return <Portal />;
}
