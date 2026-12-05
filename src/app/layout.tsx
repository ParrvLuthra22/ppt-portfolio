import type { Metadata } from "next";
import { Instrument_Serif, Inter_Tight, JetBrains_Mono } from "next/font/google";
import { SiteAnalytics } from "@/components/Analytics/SiteAnalytics";
import { MODE_SCRIPT } from "@/components/Static/mode";
import { personSchema, seo } from "@/content";
import { SITE_URL } from "./site";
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
  metadataBase: new URL(SITE_URL),
  title: seo.title,
  description: seo.description,
  alternates: { canonical: "/" },
  openGraph: { title: seo.title, description: seo.description, type: "profile", url: "/" },
  twitter: { card: "summary", title: seo.title, description: seo.description },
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
        <script
          type="application/ld+json"
          // JSON.stringify output with "<" escaped, so the content cannot close the script tag
          dangerouslySetInnerHTML={{ __html: JSON.stringify(personSchema(SITE_URL)).replace(/</g, "\\u003c") }}
        />
      </head>
      <body>
        {children}
        {/* /work/<slug> opened from inside the film renders here, over the canvas */}
        {panel}
        <SiteAnalytics />
      </body>
    </html>
  );
}
