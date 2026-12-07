"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { content } from "@/content/site";
import { BrandEmblem } from "./BrandEmblem";

const LINKS = [
  { label: "Community", href: "#metro-cinematic" },
  { label: "Mission stages", href: "#mission" },
  { label: "Event status", href: "#root-protocol" },
  { label: "Rules", href: "#rules" },
];

export function SiteNav() {
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement | null>(null);
  const drawer = useRef<HTMLElement | null>(null);
  const pathname = usePathname();
  const hrefFor = (href: string) => pathname !== "/" && href.startsWith("#") ? `/${href}` : href;

  useEffect(() => {
    if (!open) return;
    const dismiss = (event: KeyboardEvent) => {
      if (event.key === "Escape") { setOpen(false); toggle.current?.focus(); }
    };
    const outside = (event: PointerEvent) => {
      if (event.target instanceof Node && !drawer.current?.contains(event.target) && !toggle.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener("keydown", dismiss);
    document.addEventListener("pointerdown", outside);
    return () => {
      document.removeEventListener("keydown", dismiss);
      document.removeEventListener("pointerdown", outside);
    };
  }, [open]);

  return (
    <header className="signal-nav">
      <a href="#main-content" className="signal-skip">Skip to content</a>
      <div className="signal-nav__inner">
        <Link href="/" className="signal-brand" aria-label="BSides Delhi home">
          <BrandEmblem height={36} />
          <span className="signal-brand-text" aria-hidden="true">{content.wordmark.first}<span> / {content.wordmark.second}</span></span>
        </Link>
        <nav className="signal-nav__links" aria-label="Primary">
          {LINKS.map((link) => <a key={link.label} href={hrefFor(link.href)} aria-current={pathname === link.href ? "page" : undefined}>{link.label}</a>)}
        </nav>
        <div className="signal-nav__actions">
          <a className="signal-button signal-button--small" href={content.ingress.cta.href} target="_blank" rel="noopener noreferrer">Updates<span aria-hidden="true">↗</span></a>
          <button ref={toggle} className="signal-menu" type="button" aria-expanded={open} aria-controls="signal-drawer" aria-label={open ? "Close navigation" : "Open navigation"} onClick={() => setOpen(!open)}><span aria-hidden="true">{open ? "−" : "+"}</span></button>
        </div>
      </div>
      {open && <nav ref={drawer} id="signal-drawer" className="signal-drawer" aria-label="Mobile primary">
        {LINKS.map((link, i) => <a key={link.label} href={hrefFor(link.href)} onClick={() => setOpen(false)}><span className="signal-drawer__index">0{i + 1}</span>{link.label}<span aria-hidden="true">↗</span></a>)}
      </nav>}
      <noscript><style>{`.signal-menu{display:none}`}</style></noscript>
    </header>
  );
}