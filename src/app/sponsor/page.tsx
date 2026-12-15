import type { Metadata } from "next";
import { ArrowUpRight } from "lucide-react";
import { SiteNav } from "@/components/hero/site-nav";
import { SiteFooter } from "@/components/site-footer";
import { contactEmail, content } from "@/content/site";
import { chakraPetch } from "@/fonts/chakra-petch";
import "@/components/hero/delhi-hero.css";
import { KineticGrid } from "./kinetic-grid";
import styles from "./sponsor.module.css";

const { event } = content;
const emailSubject = encodeURIComponent(`Sponsorship inquiry for ${event.name}`);
const logoCount = 20;

export const metadata: Metadata = {
  title: `Call for Sponsors | ${event.name}`,
  description: "Partner with BSides Delhi and support a community-run security conference in New Delhi / NCR.",
};

export default function SponsorPage() {
  return (
    <>
      <SiteNav onSponsorsPage />
      <main id="main-content" tabIndex={-1} className={`${styles.page} ${chakraPetch.variable}`}>
        <section className={styles.hero} aria-labelledby="sponsor-title">
          <KineticGrid className={styles.kineticGrid} />
          <div className={styles.copy}>
            <p className={styles.label}>{event.name}</p>
            <h1 id="sponsor-title" className={`hero-display ${styles.title}`}>
              <span>Call for</span>{" "}
              <span>Sponsors</span>
            </h1>
            <p className={styles.intro}>
              Help bring Delhi’s cybersecurity community together for a day of research talks,
              hands-on learning, and conversations with the people doing the work.
            </p>
            <a className={styles.cta} href={`mailto:${contactEmail}?subject=${emailSubject}`}>
              Discuss sponsorship <ArrowUpRight size={17} aria-hidden="true" />
            </a>
          </div>
        </section>

        <section className={styles.sponsors} aria-labelledby="sponsor-preview-title">
          <header className={styles.sponsorHeader}>
            <h2 id="sponsor-preview-title">Sponsor preview</h2>
            <p>Illustrative logos</p>
          </header>
          <div className={styles.logoGrid} aria-hidden="true">
            {Array.from({ length: logoCount }, (_, index) => (
              <div className={styles.logoTile} key={index}>
                <span
                  className={styles.logo}
                  style={{
                    backgroundSize: `${logoCount * 100}% 100%`,
                    backgroundPositionX: `${index / (logoCount - 1) * 100}%`,
                  }}
                />
              </div>
            ))}
          </div>
        </section>

        <section className={styles.details} aria-labelledby="partner-title">
          <h2 id="partner-title">Ways to partner</h2>
          <div>
            <dl className={styles.options}>
              <div>
                <dt>Support the conference</dt>
                <dd>Help cover the costs of running an independent, volunteer-led security event.</dd>
              </div>
              <div>
                <dt>Support hands-on learning</dt>
                <dd>Ask how your team can contribute equipment or resources for workshops and security villages.</dd>
              </div>
            </dl>
            <p className={styles.note}>
              Share a little about your organisation and what you’d like to support. We’ll discuss
              sponsorship options with you.
            </p>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
