import { content } from "@/content/site";
import { SectionReveal } from "@/components/section-reveal";

export function Operation() {
  return (
    <SectionReveal id="root-protocol" className="signal-section signal-schedule" labelledBy="schedule-title">
      <div className="signal-section__label"><span>05 / EVENT STATUS</span><span>Venue: {content.event.venue}</span></div>
      <div className="signal-editorial">
        <div className="signal-schedule__intro" data-reveal><h2 id="schedule-title" className="signal-heading">See you in Delhi.</h2><p>Join us on <time dateTime={content.event.dateISO}>{content.event.date}</time>. The organisers will announce the venue.</p><p className="signal-footnote">The CTF format is proposed.<br /><a className="signal-text-link" href={content.event.website} target="_blank" rel="noopener noreferrer">Official announcements <span aria-hidden="true">↗</span></a></p></div>
        <ol className="signal-schedule__list">{content.schedule.map((event, i) => <li key={event.title} data-reveal>
          <span className="signal-schedule__number">0{i + 1}</span><div><p className="signal-schedule__date">{event.when}</p><h3>{event.title}</h3><p className="signal-schedule__description">{event.description}</p></div>
        </li>)}</ol>
      </div>
    </SectionReveal>
  );
}
