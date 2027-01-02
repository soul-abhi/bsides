import Link from "next/link";
import { MotionToggle } from "@/components/ui/motion-toggle";
import { BrandEmblem } from "./BrandEmblem";

export function SiteNav({ onSponsorsPage = false, onPapersPage = false }: { onSponsorsPage?: boolean; onPapersPage?: boolean }) {
  return (
    <header className="landing-nav">
      <a href="#main-content" className="signal-skip">Skip to content</a>
      <div className="landing-nav__inner">
        <Link href="/" className="landing-nav__brand" aria-label="BSides Delhi home">
          <BrandEmblem height={94} />
        </Link>
        <nav className="landing-nav__links" aria-label="Primary">
          <div className="landing-nav__destinations">
            <Link href="/callforpaper" aria-current={onPapersPage ? "page" : undefined}>
              Call for Papers
            </Link>
            <Link href="/sponsor" aria-current={onSponsorsPage ? "page" : undefined}>
              Call for Sponsors
            </Link>
          </div>
          <MotionToggle />
        </nav>
      </div>
    </header>
  );
}
