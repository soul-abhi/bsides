import type { Metadata } from "next";
import DelhiCinematic from "@/components/cinematic/delhi-cinematic";
import { SiteFooter } from "@/components/site-footer";

export const metadata: Metadata = {
  title: "The Metro Journey | BSides Delhi 2027",
  description: "A scroll-controlled blueprint journey from Delhi to the Blue Line: station, train, elevated tracks and a coming-soon reveal. Reference-based architecture, real OSM geography. Venue TBA.",
};

export default function CinematicPage() {
  return (
    <>
      <DelhiCinematic />
      <SiteFooter onJourneyPage />
    </>
  );
}
