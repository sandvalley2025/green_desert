import { Alexandria, IBM_Plex_Sans_Arabic } from "next/font/google";

// Same pairing as the reference design: Alexandria for headings, IBM Plex Sans Arabic for text.
export const alexandria = Alexandria({
  subsets: ["arabic", "latin"],
  weight: ["500", "700", "800"],
  variable: "--font-alexandria",
  display: "swap",
});

export const plex = IBM_Plex_Sans_Arabic({
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600"],
  variable: "--font-plex",
  display: "swap",
});
