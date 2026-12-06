import regions from "@/assets/ascii/hero-regions.json";
import { AsciiHdRenderer } from "./AsciiHdRenderer";
import { AsciiRenderer } from "./AsciiRenderer";
import { AsciiMotion } from "./AsciiMotion";
import { MorseRain } from "./MorseRain";
import "./AsciiHero.css";

export function AsciiHero({ motion = false, traced = false }: { motion?: boolean; traced?: boolean }) {
  return (
    <section id="ascii-hero" className="ascii-hero" aria-labelledby="signal-title" aria-describedby="ascii-description"
      data-ascii-motion={motion ? "pending" : undefined}
      data-ascii-effects={motion ? JSON.stringify(traced ? regions.effects : { poster: "highlight" }) : undefined}>
      <h1 id="signal-title" className="ascii-hero__sr-only">BSides Delhi 2027</h1>
      <p id="ascii-description" className="ascii-hero__sr-only">
        Red and white ASCII artwork of a skull inside the Delhi outline, above the BSides Delhi 2027 wordmark.
      </p>
      <MorseRain />
      {traced ? (
        <div className="ascii-hero__field">
          <AsciiRenderer motion={motion} />
        </div>
      ) : <AsciiHdRenderer motion={motion} />}
      {motion && <AsciiMotion />}
    </section>
  );
}
