import Image from "next/image";

// Intrinsic size of public/brand/bsides-delhi-2027.svg.
const LOGO_WIDTH = 1920;
const LOGO_HEIGHT = 819;

interface BrandEmblemProps {
  className?: string;
  height?: number;
}

/** BSides Delhi 2027 heritage emblem. Decorative: the links around it carry the accessible name. */
export function BrandEmblem({ className, height = 36 }: BrandEmblemProps) {
  return (
    <Image
      className={className}
      src="/brand/bsides-delhi-2027.svg"
      alt=""
      width={Math.round((LOGO_WIDTH / LOGO_HEIGHT) * height)}
      height={height}
      unoptimized
    />
  );
}
