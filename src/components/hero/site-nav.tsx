import Link from "next/link";
import { ArrowDown } from "lucide-react";
import { MotionToggle } from "@/components/ui/motion-toggle";
import { BrandEmblem } from "./BrandEmblem";

export function SiteNav() {
  return (
    <header className="landing-nav">
      <a href="#main-content" className="signal-skip">Skip to content</a>
      <div className="landing-nav__inner">
        <Link href="/" className="landing-nav__brand" aria-label="BSides Delhi home">
          <BrandEmblem height={94} />
        </Link>
        <nav className="landing-nav__links" aria-label="Primary">
          <a href="#metro-cinematic">
            Metro journey <ArrowDown size={16} aria-hidden="true" />
          </a>
          <MotionToggle />
        </nav>
      </div>
    </header>
  );
}
