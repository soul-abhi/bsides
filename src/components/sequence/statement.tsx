import { content } from "@/content/site";
import { SectionReveal } from "@/components/section-reveal";
import { ShieldCheck } from "lucide-react";
import { BriefingSignal } from "./briefing-signal";
import styles from "./statement.module.css";

export function Statement() {
  return (
    <SectionReveal id="about" className={`signal-section signal-briefing ${styles.briefing}`} labelledBy="briefing-title">
      <div className="signal-section__label">
        <span>02 / CTF MISSION CONCEPT</span>
        <span>FICTIONAL / PROPOSED</span>
      </div>
      <div className="signal-editorial">
        <div data-reveal>
          <h2 id="briefing-title" className={`signal-heading ${styles.heading}`} aria-label={content.briefing.title.replace("\n", " ")}>
            {content.briefing.title.split("\n").map((line, i) => i === 1
              ? <em key={line}>{line}</em>
              : <span key={line} className="signal-heading__line">{line}{" "}</span>)}
          </h2>
          <p className="signal-caption">A proposed capture-the-flag competition.<br />Not a confirmed event programme.</p>
          <BriefingSignal />
        </div>
        <div className={`signal-prose ${styles.prose}`} data-reveal>
          {content.briefing.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
          <p className="signal-footnote">{content.event.programmeNote}</p>
          <p className={`signal-scope-note ${styles.scope}`}>
            <ShieldCheck className={styles.scopeIcon} size={19} strokeWidth={1.5} aria-hidden="true" />
            <span className="signal-scope-note__label">Authorised environment only</span>
            {content.briefing.scope}
          </p>
        </div>
      </div>
      <dl className={`signal-facts ${styles.facts}`} data-reveal>
        <div className={styles.fact}><dt>Mission stages</dt><dd><span className={styles.factValue}>09</span><span className={styles.stageGlyph} aria-hidden="true">{Array.from({ length: 9 }, (_, i) => <i key={i} style={{ animationDelay: `${i * -0.18}s` }} />)}</span></dd></div>
        <div className={styles.fact}><dt>Proposed finalist teams</dt><dd><span className={styles.factValue}>15</span><span className={styles.teamGlyph} aria-hidden="true">{Array.from({ length: 15 }, (_, i) => <i key={i} style={{ animationDelay: `${i * -0.16}s` }} />)}</span></dd></div>
        <div className={styles.fact}><dt>Per competition round</dt><dd><span className={styles.factValue}>24<small>h</small></span><span className={styles.clockGlyph} aria-hidden="true" /></dd></div>
      </dl>
    </SectionReveal>
  );
}
