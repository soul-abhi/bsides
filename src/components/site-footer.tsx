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
          {onJourneyPage && <Link href="/">Conference home</Link>}
        </nav>
        <div className="footer-credits">
          <span>© {new Date().getFullYear()} BSides Delhi</span>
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
      <p className="footer-signature">Made with love by the BSides Delhi team.</p>
    </footer>
  );
}
