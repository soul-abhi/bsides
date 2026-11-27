import { SiteNav } from "@/components/hero/site-nav";
import { Ingress } from "@/components/sequence/ingress";
import { Statement } from "@/components/sequence/statement";
import { MetroCinematicSection } from "@/components/sequence/metro-cinematic-section";
import { SkullSigil } from "@/components/skull-sigil";

export function VoidLanding() {
  return (
    <div className="relative">
      <SiteNav />
      <Ingress><SkullSigil /></Ingress>
      <MetroCinematicSection />
      <Statement />
    </div>
  );
}
