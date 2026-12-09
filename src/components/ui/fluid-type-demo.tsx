"use client";

import { FluidType } from "./fluid-type";

/** Standalone preview using the site's existing fonts and monochrome palette. */
export default function FluidTypeDemo() {
  return (
    <div className="relative h-64 w-full bg-black text-white" style={{ fontFamily: "var(--signal-display)", fontWeight: 400 }}>
      <FluidType lines={["BSIDES DELHI", "2027"]} colors={["#151515", "#eeeeee", "#303030", "#ffffff"]} monochrome aberration={0} outline="rgba(255,255,255,0.9)" />
    </div>
  );
}
