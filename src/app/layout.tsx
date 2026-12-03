import type { Metadata } from "next";
import { Instrument_Serif, Inter_Tight, JetBrains_Mono } from "next/font/google";
import { profile, ui } from "@/content";
import "./globals.css";

const serif = Instrument_Serif({
  variable: "--font-serif",
  subsets: ["latin", "latin-ext"],
  weight: "400",
  style: ["normal", "italic"],
  display: "swap",
  // legacy stacks fall through to system fonts for glyphs these lack (→, ▲); no adjusted Arial in between
  adjustFontFallback: false,
});

const sans = Inter_Tight({
  variable: "--font-sans",
  subsets: ["latin", "latin-ext"],
  weight: ["300", "400", "500"],
  display: "swap",
  // legacy stacks fall through to system fonts for glyphs these lack (→, ▲); no adjusted Arial in between
  adjustFontFallback: false,
});

const mono = JetBrains_Mono({
  variable: "--font-mono",
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500"],
  display: "swap",
  // legacy stacks fall through to system fonts for glyphs these lack (→, ▲); no adjusted Arial in between
  adjustFontFallback: false,
});

export const metadata: Metadata = {
  title: ui.pageTitle,
  description: profile.headline,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${serif.variable} ${sans.variable} ${mono.variable}`}
    >
      <body>{children}</body>
    </html>
  );
}
