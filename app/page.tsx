import { MethodologySection } from "@/components/MethodologySection";
import { Hero } from "@/components/site/Hero";
import { HomeHighlights } from "@/components/site/HomeHighlights";
import { SiteShell } from "@/components/site/SiteShell";

export default function HomePage() {
  return (
    <SiteShell active="/">
      <Hero />
      <MethodologySection />
      <HomeHighlights />
    </SiteShell>
  );
}
