import type { Metadata } from "next";
import { FaqReviews } from "@/components/site/FaqReviews";
import { SiteShell } from "@/components/site/SiteShell";

export const metadata: Metadata = {
  title: "Въпроси и отзиви — Рея",
  description: "Чести въпроси за плащане, график и документи и модерирани отзиви.",
};

export default function Page() {
  return (
    <SiteShell active="/vaprosi">
      <FaqReviews />
    </SiteShell>
  );
}
