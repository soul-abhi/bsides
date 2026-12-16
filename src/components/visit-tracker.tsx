"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

export function VisitTracker() {
  const pathname = usePathname();

  useEffect(() => {
    if (pathname === "/ipa") return;
    // No cookies or client-side IP lookup. Failures never interrupt the page.
    void fetch("/api/visits", { method: "POST", credentials: "omit", keepalive: true }).catch(() => {});
  }, [pathname]);

  return null;
}
