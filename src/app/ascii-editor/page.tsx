import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AsciiEditor } from "@/components/editor/AsciiEditor";

export const metadata: Metadata = {
  title: "ASCII Studio | BSides Delhi",
  robots: { index: false, follow: false },
};

export default function AsciiEditorPage() {
  // The studio ships in development builds only. Set NEXT_PUBLIC_ASCII_EDITOR=1
  // for an explicitly enabled production preview.
  if (process.env.NODE_ENV === "production" && process.env.NEXT_PUBLIC_ASCII_EDITOR !== "1") {
    notFound();
  }

  return <AsciiEditor />;
}
