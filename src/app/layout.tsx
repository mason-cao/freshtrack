import type { Metadata, Viewport } from "next";
import { DM_Sans } from "next/font/google";
import { siteUrl } from "@/lib/site-url";
import "./globals.css";

// Self-hosted at build time, so pages make no requests to Google. The optical
// size axis keeps large headings drawn the way the Google Fonts version drew them.
const dmSans = DM_Sans({
  subsets: ["latin"],
  axes: ["opsz"],
  display: "swap",
  variable: "--font-dm-sans",
});

const defaultTitle = "FreshTrack. Stop throwing out groceries. Save money. Waste less food.";
const defaultDescription =
  "FreshTrack is a free pantry tracker that shows what's about to go bad, suggests recipes to use it up, and tells you how much you've saved. Built for busy households.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  applicationName: "FreshTrack",
  title: {
    default: defaultTitle,
    template: "%s · FreshTrack",
  },
  description: defaultDescription,
  keywords: [
    "pantry tracker",
    "food waste app",
    "reduce food waste",
    "expiration date tracker",
    "kitchen inventory",
    "use it up recipes",
    "grocery tracker",
    "save money on groceries",
    "barcode scanner app",
    "grocery barcode scanner",
    "scan food expiration date",
    "recipe search by ingredient",
    "what can I make with what I have",
  ],
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "FreshTrack",
  },
  formatDetection: {
    telephone: false,
  },
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  openGraph: {
    type: "website",
    siteName: "FreshTrack",
    title: defaultTitle,
    description: defaultDescription,
    url: siteUrl,
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: defaultTitle,
    description: defaultDescription,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  category: "productivity",
  verification: {
    google: "YW0n3kbf87Wy-tlqyQWCGuywSnu1HgjWRYOpahnucyA",
  },
};

export const viewport: Viewport = {
  themeColor: "#527a52",
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={dmSans.variable}>
      <body className="bg-cream font-sans text-stone-900 antialiased">
        {children}
      </body>
    </html>
  );
}
