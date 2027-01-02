import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { topics } from "@/app/callforpaper/topics";
import shared from "@/app/sponsor/sponsor.module.css";
import { chakraPetch } from "@/fonts/chakra-petch";
import styles from "./call-for-papers.module.css";

const details = [
  { name: "Formats", description: "A talk, workshop, training or village." },
  { name: "Topics", description: `${topics.length} areas, including AI, cloud, hardware, malware and policy.` },
  { name: "How to apply", description: "Email us a title, an abstract and a short bio. The page lists everything to include." },
  { name: "Deadline", description: "To be announced." },
];

export function CallForPapers() {
  return (
    <section id="call-for-papers" className={`${shared.page} ${styles.section} ${chakraPetch.variable}`} aria-labelledby="cfp-heading">
      <div className={shared.details}>
        <div>
          <h2 id="cfp-heading">Call for Papers</h2>
          <p className={styles.lead}>
            Found something, built something, or broke something? Share it with Delhi’s
            cybersecurity community.
          </p>
          <Link className={`${shared.cta} ${styles.cta}`} href="/callforpaper">
            View the call for papers <ArrowRight size={18} aria-hidden="true" />
          </Link>
        </div>
        <dl className={styles.details}>
          {details.map(({ name, description }) => (
            <div key={name}>
              <dt>{name}</dt>
              <dd>{description}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
