import type { Metadata } from "next";
import { ArrowUpRight } from "lucide-react";
import { KineticGrid } from "@/app/sponsor/kinetic-grid";
import shared from "@/app/sponsor/sponsor.module.css";
import { SiteNav } from "@/components/hero/site-nav";
import { SiteFooter } from "@/components/site-footer";
import { contactEmail, content } from "@/content/site";
import { chakraPetch } from "@/fonts/chakra-petch";
import "@/components/hero/delhi-hero.css";
import { CipherPage } from "./cipher-page";
import { topics } from "./topics";
import styles from "./callforpaper.module.css";

const { event } = content;

const formats = [
  { name: "Talk", description: "Present research, a tool, or a lesson learned the hard way." },
  { name: "Workshop", description: "Guide a room through a technique they can try for themselves." },
  { name: "Training", description: "Teach a skill in depth, with exercises to practise it." },
  { name: "Village", description: "Run a space where people can pick things up, take them apart and ask questions." },
];

const proposalFields = [
  { name: "Title, format and topic", description: "A clear working title, whether it’s a talk, workshop, training or village, and the topic it fits best." },
  { name: "Abstract", description: "The problem, what you did and what you found. A few paragraphs is enough." },
  { name: "Takeaways", description: "What people will know, or be able to do, when they leave." },
  { name: "About you", description: "A short bio and any links to your work. Tell us if this is your first time speaking." },
  { name: "What you need", description: "Equipment, room setup or anything else that would help you present." },
];

function proposalLink(format?: string) {
  const subject = `${format ?? "Paper"} proposal for ${event.name}`;
  const body = [
    "Title:",
    `Format: ${format ?? "Talk / Workshop / Training / Village"}`,
    "Topic:",
    "Abstract:",
    "Takeaways:",
    "About you (name, short bio, links):",
    "What you need (equipment, room setup):",
  ].join("\r\n\r\n");
  return `mailto:${contactEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export const metadata: Metadata = {
  title: `Call for Papers | ${event.name}`,
  description: "Propose a talk, workshop, training or village for BSides Delhi, a community-run security conference in New Delhi / NCR.",
};

export default function CallForPaperPage() {
  return (
    <>
      <SiteNav onPapersPage />
      <main id="main-content" tabIndex={-1} className={`${shared.page} ${chakraPetch.variable}`}>
        <section className={shared.hero} aria-labelledby="cfp-title">
          <KineticGrid className={shared.kineticGrid} />
          <div className={styles.heroGrid}>
            <div className={shared.copy}>
              <p className={shared.label}>{event.name}</p>
              <h1 id="cfp-title" className={`hero-display ${shared.title}`}>
                <span>Call for</span>{" "}
                <span>Papers</span>
              </h1>
              <p className={shared.intro}>
                Found something, built something, or broke something? Bring it to Delhi’s
                cybersecurity community.
              </p>
              <a className={shared.cta} href={proposalLink()}>
                Email your proposal <ArrowUpRight size={17} aria-hidden="true" />
              </a>
              <dl className="dh-meta">
                <div>
                  <dt>Event date</dt>
                  <dd><time dateTime={event.dateISO}>{event.date}</time></dd>
                </div>
                <div>
                  <dt>Venue</dt>
                  <dd>{event.venue}</dd>
                </div>
                <div>
                  <dt>Submission deadline</dt>
                  <dd>TBA</dd>
                </div>
              </dl>
            </div>
            <CipherPage className={styles.sheet} />
          </div>
        </section>

        <section className={shared.sponsors} aria-labelledby="formats-title">
          <header className={shared.sponsorHeader}>
            <h2 id="formats-title">Pick a format</h2>
            <p>Each one opens an email draft</p>
          </header>
          <ul className={styles.formats}>
            {formats.map(({ name, description }) => (
              <li key={name}>
                <a className={styles.format} href={proposalLink(name)}>
                  <h3>{name}</h3>
                  <p>{description}</p>
                  <span className={styles.formatAction}>
                    Propose a {name.toLowerCase()} <ArrowUpRight size={17} aria-hidden="true" />
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </section>

        <section className={`${shared.sponsors} ${styles.topicsSection}`} aria-labelledby="topics-title">
          <header className={shared.sponsorHeader}>
            <h2 id="topics-title">Topics</h2>
            <p>{topics.length} areas</p>
          </header>
          <ol>
            {topics.map(({ title, items }, index) => (
              <li className={styles.topic} key={title}>
                <span className={styles.topicNumber} aria-hidden="true">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <h3>{title}</h3>
                <ul>
                  {items.map(item => <li key={item}>{item}</li>)}
                </ul>
              </li>
            ))}
          </ol>
        </section>

        <section className={`${shared.details} ${styles.ruled}`} aria-labelledby="proposal-title">
          <h2 id="proposal-title">What to send</h2>
          <div>
            <dl className={shared.options}>
              {proposalFields.map(({ name, description }) => (
                <div key={name}>
                  <dt>{name}</dt>
                  <dd>{description}</dd>
                </div>
              ))}
            </dl>
            <p className={shared.note}>
              Keep it about the work, not a product pitch. If it covers a vulnerability that hasn’t
              been fixed, tell us where disclosure stands.
            </p>
            <a className={shared.cta} href={proposalLink()}>
              Email your proposal <ArrowUpRight size={17} aria-hidden="true" />
            </a>
            <p className={styles.address}>
              Or write to <a href={`mailto:${contactEmail}`}>{contactEmail}</a>
            </p>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
