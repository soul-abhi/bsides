import localFont from "next/font/local";

export const chakraPetch = localFont({
  src: [
    { path: "./ChakraPetch-Regular.woff2", weight: "400" },
    { path: "./ChakraPetch-Bold.woff2", weight: "700" },
  ],
  variable: "--font-chakra-petch",
  display: "swap",
});
