import type { Metadata } from "next";
import { AsciiHero } from "@/components/AsciiHero/AsciiHero";

export const metadata: Metadata = { title: "BSides Delhi 2027 | ASCII Motion Preview" };

export default function HeroMotion() {
  return <main><AsciiHero motion /></main>;
}
