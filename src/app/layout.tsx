import type { Metadata } from "next";
import { Source_Sans_3, Source_Serif_4, Caveat } from "next/font/google";
import { ProgressProvider } from "@/components/ProgressProvider";
import { SiteHeader } from "@/components/SiteHeader";
import "./globals.css";

const sans = Source_Sans_3({
  variable: "--font-source-sans",
  subsets: ["latin"],
});

const serif = Source_Serif_4({
  variable: "--font-source-serif",
  subsets: ["latin"],
});

const hand = Caveat({
  variable: "--font-hand",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Prep4IELTS UK — IELTS General Training UKVI",
  description:
    "Daily Listening, Reading and Writing practice for IELTS General Training UKVI, with computer and paper modes.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-GB" className={`${sans.variable} ${serif.variable} ${hand.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <ProgressProvider>
          <SiteHeader />
          <div className="flex-1">{children}</div>
        </ProgressProvider>
      </body>
    </html>
  );
}
