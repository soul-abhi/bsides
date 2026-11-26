import { content } from "@/content/site";
import Link from "next/link";
import { CicadaSigil } from "@/components/cicada-sigil";

export function SiteFooter() {
  return (
    <footer className="signal-footer">
      <div className="signal-footer__inner">
        <div className="signal-section__label"><span>END OF TRANSMISSION</span><span>THE NEXT MOVE IS YOURS</span></div>
        <div className="signal-footer__main"><div className="signal-footer__invitation"><p>Keep the channel open.</p><a className="signal-button signal-button--filled" href={content.footer.cta.href} target="_blank" rel="noopener noreferrer">{content.footer.cta.label}<span aria-hidden="true">↗</span></a></div><div className="signal-footer__sigil"><CicadaSigil compact /></div></div>
        <div className="signal-footer__bottom">
          <Link href="/" className="signal-brand">{content.wordmark.first}<span> / {content.wordmark.second}</span></Link>
          <nav aria-label="Footer"><ul>{content.footer.links.map((link) => <li key={link.label}><a href={link.href} {...(link.href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}>{link.label}</a></li>)}</ul></nav>
          <a href="https://bsides.org/" target="_blank" rel="noopener noreferrer" className="signal-footer__credit">{content.footer.credit}<span aria-hidden="true">↗</span></a>
        </div>
        <div className="signal-footer__disclaimer"><p>{content.footer.disclaimer}</p><p>{content.footer.attribution}</p></div>
      </div>
    </footer>
  );
}
