import { content } from "@/content/site";
import { SectionReveal } from "@/components/section-reveal";

export function Protocol() {
  return (
    <SectionReveal id="rules" className="signal-section signal-rules" labelledBy="rules-title">
      <div className="signal-section__label"><span>06 / PROPOSED CTF RULES</span><span>KNOW THE BOUNDARIES</span></div>
      <div className="signal-editorial"><div data-reveal><h2 id="rules-title" className="signal-heading">Rules of<br /><em>engagement.</em></h2><p className="signal-caption">Proposed boundaries for both rounds.<br />Final rules come from the organisers.</p></div>
        <ol className="signal-rules__list">{content.rules.map((rule, i) => <li key={rule.title} data-reveal><span className="signal-eyebrow">0{i + 1}</span><div><h3>{rule.title}</h3><p>{rule.description}</p></div></li>)}</ol>
      </div>
    </SectionReveal>
  );
}
