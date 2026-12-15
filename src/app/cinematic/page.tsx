import type { Metadata } from "next";
import DelhiCinematic from "@/components/cinematic/delhi-cinematic";
import { SiteFooter } from "@/components/site-footer";

export const metadata: Metadata = {
  title: "The Metro Journey | BSides Delhi 2027",
  description: "A scroll-controlled journey through Delhi’s Blue Line that ends with the BSides Delhi 2027 announcement.",
};

export default function CinematicPage() {
  return (
    <>
      <DelhiCinematic />
      <SiteFooter onJourneyPage />
    </>
  );
}
