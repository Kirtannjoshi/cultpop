import type { Metadata } from "next";
import { Inter, Fraunces } from "next/font/google";
import "./globals.css";
import { Navbar } from "@/components/Navbar";
import { MobileBottomNav } from "@/components/MobileBottomNav";
import { OfflineDetector } from "@/components/OfflineDetector";
import { ServiceWorkerRegister } from "@/components/ServiceWorkerRegister";
import { Providers } from "./providers";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
  weight: ["600", "700", "800"],
});

export const metadata: Metadata = {
  metadataBase: new URL('https://cultpop.com'),
  title: "CultPop — Log what you love, argue about it.",
  description: "Cult (niche obsession) × Pop (mainstream). The cultural logbook for movies, TV, music, games, and books.",
  manifest: "/manifest.json",
  icons: {
    icon: [
      { url: '/brand/icons/default/favicon.svg', type: 'image/svg+xml' },
      { url: '/brand/icons/default/favicon-32.png', sizes: '32x32', type: 'image/png' },
      { url: '/brand/icons/default/favicon-16.png', sizes: '16x16', type: 'image/png' },
    ],
    apple: [
      { url: '/brand/icons/default/apple-touch-icon-180.png', sizes: '180x180', type: 'image/png' },
    ],
  },
  openGraph: {
    title: "CultPop — Log what you love, argue about it.",
    description: "The cultural logbook for movies, TV, music, games, and books.",
    url: "https://cultpop.com",
    siteName: "CultPop",
    images: [
      {
        url: "/brand/social/og-image-1200x630.png",
        width: 1200,
        height: 630,
        alt: "CultPop — Log what you love, argue about it.",
      },
    ],
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "CultPop — Log what you love, argue about it.",
    description: "The cultural logbook for movies, TV, music, games, and books.",
    images: ["/brand/social/og-image-1200x630.png"],
  },
};

import { Footer } from "@/components/Footer";
import { PageTransition } from "@/components/PageTransition";

export const viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  userScalable: true,
  viewportFit: "cover" as const,
  themeColor: "#0B0A09",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      data-scroll-behavior="smooth"
      className={`${inter.variable} ${fraunces.variable} h-full antialiased`}
    >
      <head>
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <meta name="apple-mobile-web-app-title" content="CultPop" />
        <meta name="mobile-web-app-capable" content="yes" />
        <script
          dangerouslySetInnerHTML={{
            __html: `
              try {
                var theme = localStorage.getItem('cultpop_theme') || 'dark';
                var resolved = theme;
                if (theme === 'system') {
                  resolved = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
                }
                document.documentElement.classList.add(resolved);
                document.documentElement.setAttribute('data-theme', resolved);
                document.documentElement.style.colorScheme = resolved;
              } catch (e) {}
            `,
          }}
        />
      </head>
      <body className="min-h-full flex flex-col bg-background text-text-primary transition-colors duration-200 selection:bg-[#FF4B2B] selection:text-[#0B0A09]">
        <Providers>
          <OfflineDetector />
          <ServiceWorkerRegister />
          <Navbar />
          <main className="flex-grow pb-24 md:pb-0">
            <PageTransition>
              {children}
            </PageTransition>
          </main>
          <Footer />
          <MobileBottomNav />
        </Providers>
      </body>
    </html>
  );
}


