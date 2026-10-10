import type { Metadata } from "next";
import { Inter, Syne } from "next/font/google";
import "./globals.css";
import { Navbar } from "@/components/Navbar";
import { Providers } from "./providers";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const syne = Syne({
  variable: "--font-syne",
  weight: ["700", "800"],
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "CultPop - Editorial Media Library",
  description: "A calm, editorial media logbook for movies, TV, music, books, and games.",
  icons: {
    icon: '/brand/cultpop-icon-minimal.svg',
    apple: '/brand/cultpop-icon.svg',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${syne.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#0B0B0C] text-[#F2F2F0] selection:bg-[#D4F000] selection:text-[#0B0B0C]">
        <Providers>
          <Navbar />
          <main className="flex-grow pb-24 md:pb-0">
            {children}
          </main>
        </Providers>
      </body>
    </html>
  );
}

