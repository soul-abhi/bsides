import type { Metadata } from "next";
import { AsciiHero } from "@/components/AsciiHero/AsciiHero";

export const metadata: Metadata = { title: "BSides Delhi 2027 | Hand-Traced ASCII Preview" };

export default function TracedHeroMotion() {
  return <main><AsciiHero motion traced /></main>;
}
