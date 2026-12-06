import { SiteNav } from "@/components/hero/site-nav";
import { DelhiHero } from "@/components/hero/delhi-hero";
import { Statement } from "@/components/sequence/statement";
import { MetroCinematicSection } from "@/components/sequence/metro-cinematic-section";
import "@/components/hero/delhi-hero.css";

export function VoidLanding() {
  return (
    <div className="relative">
      <div className="landing-top">
        <SiteNav />
        <DelhiHero />
      </div>
      <div id="main-content" tabIndex={-1}>
        <MetroCinematicSection />
        <Statement />
      </div>
    </div>
  );
}
