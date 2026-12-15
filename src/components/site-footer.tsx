import Link from "next/link";
import Image from "next/image";
import { content } from "@/content/site";
import { AsciiField } from "@/components/ui/ascii-field";
import "./site-footer.css";

const connectLinks = content.footer.links.filter((link) => link.href !== "/#rules");

export function SiteFooter({ onJourneyPage = false }: { onJourneyPage?: boolean }) {
  return (
    <footer className="footer" id="site-footer" tabIndex={-1} aria-labelledby="footer-title">
      <div className="footer-inner">
        <AsciiField className="footer-ascii-field" sweep={false} />
        <div>
          <h2 id="footer-title" className="footer-title"><Link href="/">BSides Delhi {content.event.edition}</Link></h2>
          <p className="footer-note"><time dateTime={content.event.dateISO}>{content.event.date}</time> · Venue: {content.event.venue}</p>
          <nav className="footer-socials" aria-label="Social media">
            {content.footer.socialLinks.map((social) => (
              <a
                key={social.icon}
                href={social.href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={"accessibleLabel" in social ? social.accessibleLabel : undefined}
              >
                <Image src={`/media/social/${social.icon}.svg`} width={17} height={17} alt="" unoptimized />
                {social.label}
              </a>
            ))}
          </nav>
        </div>
        <nav className="footer-links" aria-label="Connect with BSides Delhi">
          {connectLinks.map(({ label, href }) => (
            <a key={label} href={href} {...(href.startsWith("https://") ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
              {label}
            </a>
          ))}
          {onJourneyPage ? (
            <Link href="/">Conference home</Link>
          ) : (
            <Link href="/cinematic" prefetch={false}>Full Metro journey</Link>
          )}
        </nav>
        <div className="footer-credits">
          <span>© {new Date().getFullYear()} BSides Delhi</span>
          <details className="footer-map">
            <summary>Map credits</summary>
            <a href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors / ODbL</a>
            <a href="/media/delhi/corridor-sources.json">Blue Line sources</a>
            <a href="/media/delhi/corridor.json.gz" download>Blue Line data (ODbL)</a>
            <a href="/media/delhi/sources.json">Delhi map sources</a>
            <a href="/media/delhi/source-geometry.json.gz" download>Delhi map data (ODbL)</a>
          </details>
        </div>
      </div>
      <Image
        className="footer-skyline"
        src="/media/delhi-street-life-ink.webp"
        alt=""
        width={3840}
        height={1278}
        quality={90}
        sizes="100vw"
      />
      <p className="footer-signature">
        made by love &amp; team <span>bsides delhi</span>
      </p>
    </footer>
  );
}
