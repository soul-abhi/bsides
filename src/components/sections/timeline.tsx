import { content } from "@/content/site";
import { SectionReveal } from "@/components/section-reveal";

export function Timeline() {
  const { format } = content;
  return (
    <SectionReveal id="timeline" className="signal-section signal-format" labelledBy="format-title">
      <div className="signal-section__label"><span>04 / PROPOSED CTF FORMAT</span><span>PENDING CONFIRMATION</span></div>
      <div className="signal-section__intro" data-reveal><h2 id="format-title" className="signal-heading" aria-label={format.title.replace("\n", " ")}>{format.title.split("\n").map((line, i) => i === 1 ? <em key={line}>{line}</em> : <span key={line} className="signal-heading__line">{line}{" "}</span>)}</h2><p>{format.intro}</p></div>
      <div className="signal-rounds">
        {[format.qualifier, format.final].map((round, i) => <article className="signal-round" key={round.title} data-reveal>
          <div className="signal-round__top"><span className="signal-eyebrow">ROUND 0{i + 1} / {i ? "OFFLINE FINAL" : "ONLINE QUALIFIER"}</span><span className="signal-round__number" aria-hidden="true">0{i + 1}</span></div>
          <h3>{round.title}</h3>
          <p className="signal-round__date">{round.date}<span>{round.duration}</span></p>
          <p className="signal-round__description">{round.description}</p>
          <div className="signal-round__bottom"><span>{i ? "Attack. Defend. Advance." : "Top 15 teams advance."}</span><a href={content.ingress.cta.href} target="_blank" rel="noopener noreferrer" aria-label={`BSides Delhi programme updates: ${round.title}`}>Updates <span aria-hidden="true">↗</span></a></div>
        </article>)}
      </div>
      <div className="signal-range" data-reveal><h3>Inside the physical range.</h3><ul>{format.infrastructure.map((item) => <li key={item}>{item}</li>)}</ul></div>
    </SectionReveal>
  );
}
