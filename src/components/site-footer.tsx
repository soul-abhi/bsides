import Link from "next/link";
import Image from "next/image";
import localFont from "next/font/local";
import { content } from "@/content/site";
import { BrandEmblem } from "@/components/hero/BrandEmblem";
import "./site-footer.css";

const footerDisplay = localFont({
  src: "../fonts/Anton-Regular.ttf",
  weight: "400",
  style: "normal",
  display: "swap",
  preload: false,
  variable: "--font-footer-display",
});

const YEAR = new Date().getFullYear();

const EXPLORE_LINKS = [
  { label: "Community", href: "/#metro-cinematic" },
  { label: "Mission stages", href: "/#mission" },
  { label: "Event status", href: "/#root-protocol" },
  { label: "Rules", href: "/#rules" },
];

const CONNECT_LINKS = content.footer.links.filter((link) => link.href !== "/#rules");

export function SiteFooter() {
  return (
    <footer className="footer" aria-labelledby="footer-title">
      <div className="footer-inner">
        <div className="footer-masthead">
          <span>07 / End of transmission</span>
          <span>New Delhi / NCR</span>
        </div>

        <div className="footer-main">
          <div className="footer-signoff">
            <Link href="/" className="footer-logo" aria-label="BSides Delhi home">
              <BrandEmblem height={67} />
              <span className="footer-wordmark" aria-hidden="true">
                {content.wordmark.first} {content.wordmark.second}
              </span>
            </Link>

            <h2 id="footer-title" className={`footer-title ${footerDisplay.variable}`}>
              <span>New Delhi.</span>
              <span className="footer-title__tagline">Independent by design.</span>
            </h2>

            <p className="footer-note">{content.footer.note}</p>
          </div>

          <div className="footer-directory">
            <nav className="footer-column" aria-label="Explore">
              <p className="footer-column__label">Explore</p>
              <ul>
                {EXPLORE_LINKS.map((link) => (
                  <li key={link.label}>
                    <a href={link.href}>{link.label}</a>
                  </li>
                ))}
              </ul>
            </nav>

            <nav className="footer-column" aria-label="Connect">
              <p className="footer-column__label">Connect</p>
              <ul>
                {CONNECT_LINKS.map((link) => {
                  const external = link.href.startsWith("http");
                  return (
                    <li key={link.label}>
                      <a
                        href={link.href}
                        {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                      >
                        {link.label}
                        {external ? <span aria-hidden="true">↗</span> : null}
                      </a>
                    </li>
                  );
                })}
              </ul>
            </nav>

            <div className="footer-column footer-column--meta">
              <p className="footer-column__label">Event</p>
              <dl>
                <div>
                  <dt>Date</dt>
                  <dd>{content.event.date}</dd>
                </div>
                <div>
                  <dt>Format</dt>
                  <dd>Talks · Workshops · CTF</dd>
                </div>
                <div>
                  <dt>Venue</dt>
                  <dd>{content.event.venue}</dd>
                </div>
              </dl>
            </div>
          </div>
        </div>

        <div className="footer-legal">
          <div className="footer-legal__row">
            <span>© {YEAR} BSides Delhi</span>
            <span>{content.footer.attribution}</span>
            <span className="footer-legal__coord" aria-hidden="true">28.6139° N / 77.2090° E</span>
          </div>
          <p>{content.footer.disclaimer}</p>
        </div>
      </div>

      <div className="footer-skyline" aria-hidden="true">
        <Image
          className="footer-skyline__image"
          src="/media/delhi-street-life-ink.webp"
          alt=""
          width={3840}
          height={1278}
          quality={95}
          sizes="100vw"
        />
      </div>
    </footer>
  );
}
