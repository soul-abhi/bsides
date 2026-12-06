import RidgelineDitherFooter from "@/components/footer/ridgeline-dither-footer";
import "./site-footer.css";

const YEAR = new Date().getFullYear();

const COLUMNS = [
  {
    title: "Event",
    links: [
      { label: "Community", href: "/#metro-cinematic" },
      { label: "Mission stages", href: "/#mission" },
      { label: "Event status", href: "/#root-protocol" },
      { label: "Rules", href: "/#rules" },
    ],
  },
  {
    title: "Programme",
    links: [
      { label: "CTF concept", href: "/#about" },
      { label: "Qualifier", href: "/#root-protocol", badge: "Proposed" },
      { label: "Final", href: "/#root-protocol", badge: "Proposed" },
      { label: "Schedule", href: "/#root-protocol" },
    ],
  },
  {
    title: "Chapter",
    links: [
      { label: "Official site", href: "https://bsidesdelhi.com/" },
      { label: "BSides community", href: "https://bsides.org/chapters/" },
      { label: "Contact", href: "mailto:poc@bsidesdelhi.com" },
    ],
  },
];

const SOCIALS = [
  { icon: "instagram" as const, href: "https://instagram.com/securitybsidesdelhi", label: "Instagram" },
];

// Snowy monochrome: paper white through cold greys to a near-black ridge, with
// one red heart in the credit line.
const SNOW = {
  paper: "#f5f8f9",
  ink: "#0a0d0e",
  muted: "#5d696f",
  line: "#dbe4e8",
  heart: "#e0161d",
  tones: ["#f5f8f9", "#e7eef1", "#cfd9de", "#b1bdc4", "#8b989f", "#5a666d", "#1e2429"],
};

export function SiteFooter() {
  return (
    <RidgelineDitherFooter
      name="BSides Delhi"
      brandHref="/"
      tagline="A community-run security conference in New Delhi / NCR. Talks, workshops and a proposed CTF. Independent by design."
      columns={COLUMNS}
      socials={SOCIALS}
      copyright={`© ${YEAR} BSides Delhi. Event details TBA. Fictional CTF scenario.`}
      credit={{ label: "the Security BSides community", href: "https://bsides.org/chapters/" }}
      preset="evergreen"
      palette={SNOW}
      seed={7}
      ridges={6}
      pixel={2}
      mist={0.82}
      drift={0.85}
      maxWidth="100%"
      fontFamily="var(--font-jetbrains-mono), ui-monospace, monospace"
      monoFamily="var(--font-jetbrains-mono), ui-monospace, monospace"
      height="660px"
      sceneMinHeight="260px"
      className="site-footer"
    />
  );
}
