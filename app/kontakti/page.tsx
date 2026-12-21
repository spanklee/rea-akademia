import type { Metadata } from "next";
import { Contacts } from "@/components/site/Contacts";
import { SiteShell } from "@/components/site/SiteShell";

export const metadata: Metadata = {
  title: "Контакти — Рея",
  description: "Адрес, телефони, работно време и безплатна консултация — ж.к. Хладилника, София.",
};

export default function Page() {
  return (
    <SiteShell active="/kontakti">
      <Contacts />
    </SiteShell>
  );
}
