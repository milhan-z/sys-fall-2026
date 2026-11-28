import type { Metadata, Viewport } from "next";
import { Lexend, Nunito } from "next/font/google";
import { site } from "@/data/site";
import "./globals.css";

// The game's own UI face isn't public. Lexend has the same open, rounded
// geometric shapes and reads well small on a phone.
const lexend = Lexend({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "800"],
  variable: "--font-lexend",
  display: "swap",
});

// Heavy rounded caps for the title, close to the chunky lettering on the
// expansion pack key art.
const nunito = Nunito({
  subsets: ["latin"],
  weight: ["900"],
  variable: "--font-pack",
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
    <html lang="en" className={`${lexend.variable} ${nunito.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: boot }} />
        <link rel="preconnect" href="https://www.youtube.com" />
      </head>
      <body>{children}</body>
    </html>
  );
}
