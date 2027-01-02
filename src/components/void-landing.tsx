import { SiteNav } from "@/components/hero/site-nav";
import { DelhiHero } from "@/components/hero/delhi-hero";
import { CallForPapers } from "@/components/sections/call-for-papers";
import { MetroCinematicSection } from "@/components/sequence/metro-cinematic-section";
import "@/components/hero/delhi-hero.css";

export function VoidLanding() {
  return (
    <>
      <SiteNav />
      <main id="main-content" tabIndex={-1}>
        <DelhiHero />
        <CallForPapers />
        <MetroCinematicSection />
      </main>
    </>
  );
}
