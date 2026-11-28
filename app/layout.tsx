import type { Metadata, Viewport } from "next";
import { Lexend } from "next/font/google";
import { site } from "@/data/site";
import "./globals.css";

// The game's own typeface (The Sims Sans) isn't licensed for the web, so it
// never ships here. Lexend is its closest free match, measured glyph by glyph.
const lexend = Lexend({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "800"],
  variable: "--font-lexend",
  display: "swap",
});

export const metadata: Metadata = {
  title: site.meta.title,
  description: site.meta.description,
  openGraph: {
    title: site.meta.title,
    description: site.meta.description,
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#231a78",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

// Runs before first paint so the loading screen covers the page with no flash.
// Every visit starts at the top, like starting the game again: no restored
// scroll position and no jump to an old #section.
const boot = `document.documentElement.classList.add('booting');try{history.scrollRestoration='manual';if(location.hash)history.replaceState(null,'',location.pathname+location.search);scrollTo(0,0)}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={lexend.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: boot }} />
        <link rel="preconnect" href="https://www.youtube.com" />
      </head>
      <body>{children}</body>
    </html>
  );
}
