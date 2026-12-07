"use client";

import ReactDOM from "react-dom";

// The display face is loaded from Google Fonts at runtime rather than through
// next/font/google, because the project build intentionally avoids build-time
// font requests (see layout.tsx). React 19 hoists the preconnects and the
// stylesheet into <head>.
const HREF = "https://fonts.googleapis.com/css2?family=Bungee&display=swap";

export function DisplayFont() {
  ReactDOM.preconnect("https://fonts.googleapis.com");
  ReactDOM.preconnect("https://fonts.gstatic.com", { crossOrigin: "anonymous" });
  ReactDOM.preinit(HREF, { as: "style", precedence: "default" });
  return null;
}
