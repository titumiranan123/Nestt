import { DM_Sans, Inter, Montserrat } from "next/font/google";

export const siteFont = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800", "900"],
  display: "swap",
  variable: "--font-nestt-inter",
});

export const homePageFont = DM_Sans({
  subsets: ["latin"],
  axes: ["opsz"],
  style: ["normal", "italic"],
  display: "swap",
});

export const homePageAccentFont = Montserrat({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-nestt-montserrat",
});
