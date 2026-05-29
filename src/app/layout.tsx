import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});
 
export const metadata: Metadata = {
  title: "BusinessFlow",
  description:
    "Mobile-first closing ledger and inventory operations for retail and wholesale merchants.",
  keywords: [
    "BusinessFlow",
    "merchant SaaS",
    "retail ledger",
    "wholesale inventory",
    "signature payout",
    "closing ledger",
  ],
  applicationName: "BusinessFlow",
  metadataBase: new URL("https://businessflow.example"),
  openGraph: {
    title: "BusinessFlow",
    description:
      "A mobile-first SaaS platform for merchant closing ledgers, staff payouts, and inventory operations.",
    type: "website",
    url: "/",
    siteName: "BusinessFlow",
  },
  twitter: {
    card: "summary_large_image",
    title: "BusinessFlow",
    description:
      "Merchant-first SaaS for closing ledgers, payout signatures, and inventory control.",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-screen bg-background text-foreground">
        {children}
      </body>
    </html>
  );
}