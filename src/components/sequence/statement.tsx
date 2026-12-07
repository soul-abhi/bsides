import { content } from "@/content/site";
import { SectionReveal } from "@/components/section-reveal";

export function Statement() {
  return (
    <SectionReveal id="about" className="signal-section signal-briefing" labelledBy="briefing-title">
      <div className="signal-section__label">
        <span>02 / CTF MISSION CONCEPT</span>
        <span>FICTIONAL / PROPOSED</span>
      </div>
      <div className="signal-editorial">
        <div data-reveal>
          <h2 id="briefing-title" className="signal-heading" aria-label={content.briefing.title.replace("\n", " ")}>
            {content.briefing.title.split("\n").map((line, i) => i === 1
              ? <em key={line}>{line}</em>
              : <span key={line} className="signal-heading__line">{line}{" "}</span>)}
          </h2>
          <p className="signal-caption">A proposed capture-the-flag competition.<br />Not a confirmed event programme.</p>
        </div>
        <div className="signal-prose" data-reveal>
          {content.briefing.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
          <p className="signal-footnote">{content.event.programmeNote}</p>
          <p className="signal-scope-note">
            <span className="signal-scope-note__label">Authorised environment only</span>
            {content.briefing.scope}
          </p>
        </div>
      </div>
      <dl className="signal-facts" data-reveal>
        <div><dt>Mission stages</dt><dd>09</dd></div>
        <div><dt>Proposed finalist teams</dt><dd>15</dd></div>
        <div><dt>Per competition round</dt><dd>24<span>h</span></dd></div>
      </dl>
    </SectionReveal>
  );
}
