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

// Link previews (WhatsApp, Instagram, Telegram, iMessage) read these tags from the
// server-rendered head. The title carries no branding, which goes in site_name;
// the picture is 1200x630 with everything important in its centre square,
// because small previews crop it to a square.
export const metadata: Metadata = {
  metadataBase: new URL(site.meta.url),
  title: site.meta.title,
  description: site.meta.description,
  alternates: { canonical: "/" },
  openGraph: {
    title: site.meta.shareTitle,
    description: site.meta.shareDescription,
    url: "/",
    siteName: site.household,
    type: "website",
    locale: "en_US",
    images: [{ url: "/og.jpg", width: 1200, height: 630, alt: site.meta.shareAlt }],
  },
  twitter: {
    card: "summary_large_image",
    title: site.meta.shareTitle,
    description: site.meta.shareDescription,
    images: ["/og.jpg"],
  },
};

export const viewport: Viewport = {
  themeColor: "#231a78",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  // Some phone browsers repaint pages dark on their own. The design is light only, so opt out.
  colorScheme: "only light",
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
      </head>
      <body>{children}</body>
    </html>
  );
}
