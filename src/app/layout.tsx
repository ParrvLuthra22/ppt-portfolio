import type { Metadata } from "next";
import { Instrument_Serif, Inter_Tight, JetBrains_Mono } from "next/font/google";
import { MODE_SCRIPT } from "@/components/Static/mode";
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

/** Absolute base for share-card URLs: the production domain on Vercel, localhost otherwise. */
const site = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(site),
  title: ui.pageTitle,
  description: profile.headline,
};

export default function RootLayout({ children, panel }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${serif.variable} ${sans.variable} ${mono.variable}`}
      // the head script below sets data-mode before React hydrates
      suppressHydrationWarning
    >
      <head>
        {/* film or text, decided before the first paint (src/components/Static/mode.ts) */}
        <script dangerouslySetInnerHTML={{ __html: MODE_SCRIPT }} />
      </head>
      <body>
        {children}
        {/* /work/<slug> opened from inside the film renders here, over the canvas */}
        {panel}
      </body>
    </html>
  );
}
