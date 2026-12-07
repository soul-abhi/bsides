import Link from "next/link";
import { content } from "@/content/site";
import { BrandEmblem } from "@/components/hero/BrandEmblem";
import "./site-footer.css";

const YEAR = new Date().getFullYear();

export function SiteFooter() {
  return (
    <footer className="footer">
      <div className="footer-inner">
        <div className="footer-brand">
          <Link href="/" className="footer-logo" aria-label="BSides Delhi home">
            <BrandEmblem height={40} />
            <span className="footer-name" aria-hidden="true">
              {content.wordmark.first} {content.wordmark.second}
            </span>
          </Link>
          <p className="footer-note">{content.footer.note}</p>
        </div>

        <nav className="footer-nav" aria-label="Footer">
          {content.footer.links.map((link) => (
            <a key={link.label} href={link.href}>
              {link.label}
            </a>
          ))}
        </nav>

        <div className="footer-legal">
          <span>© {YEAR} BSides Delhi</span>
          <span>{content.footer.disclaimer}</span>
        </div>
      </div>
    </footer>
  );
}