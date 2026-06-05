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
  title: {
    default: "BusinessFlow",
    template: "%s | BusinessFlow",
  },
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
  alternates: {
    canonical: "/",
    languages: {
      "en-US": "/",
      "hi-IN": "/hi",
      "kn-IN": "/kn",
    },
  },
  authors: [{ name: "BusinessFlow" }],
  creator: "BusinessFlow",
  openGraph: {
    title: "BusinessFlow",
    description:
      "A mobile-first SaaS platform for merchant closing ledgers, staff payouts, and inventory operations.",
    type: "website",
    url: "/",
    siteName: "BusinessFlow",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "BusinessFlow — merchant ledger, payroll, inventory",
      },
    ],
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
      suppressHydrationWarning
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(() => {
              try {
                const key = 'businessflow_theme';
                const stored = window.localStorage.getItem(key);
                const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
                const theme = stored === 'dark' || (!stored && prefersDark) ? 'dark' : 'light';
                document.documentElement.dataset.theme = theme;
                document.documentElement.style.colorScheme = theme;
              } catch (error) {
                document.documentElement.dataset.theme = 'light';
                document.documentElement.style.colorScheme = 'light';
              }
            })();`,
          }}
        />
      </head>
      <body className="min-h-screen bg-background text-foreground app-shell">
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@graph": [
                {
                  "@type": "Organization",
                  "name": "BusinessFlow",
                  "url": "https://businessflow.example",
                  "logo": "https://businessflow.example/logo.png",
                  "sameAs": []
                },
                {
                  "@type": "WebSite",
                  "url": "https://businessflow.example",
                  "name": "BusinessFlow",
                  "potentialAction": {
                    "@type": "SearchAction",
                    "target": "https://businessflow.example/search?q={search_term_string}",
                    "query-input": "required name=search_term_string"
                  }
                }
              ]
            }),
          }}
        />
        {children}
      </body>
    </html>
  );
}