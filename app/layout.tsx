import type { Metadata } from "next";
import { DM_Sans, Spline_Sans_Mono } from "next/font/google";
import localFont from "next/font/local";
import { ApplicationProviders } from "@/components/providers/ApplicationProviders";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import "./globals.css";

const satoshiFont = localFont({
  src: "./fonts/Satoshi-Variable.woff2",
  variable: "--font-satoshi",
  weight: "300 900",
  style: "normal",
  display: "swap",
});

const dmSansFont = DM_Sans({
  variable: "--font-dm-sans",
  subsets: ["latin"],
  display: "swap",
});

const splineSansMonoFont = Spline_Sans_Mono({
  variable: "--font-spline-sans-mono",
  subsets: ["latin"],
  weight: ["500", "600"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Chess232 — The Home of Sierra Leone Chess",
    template: "%s — Chess232",
  },
  description:
    "Discover Sierra Leone's chess players, track national Rapid, Blitz, and Bullet rankings synchronized from Chess.com, and explore verified player profiles.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${satoshiFont.variable} ${dmSansFont.variable} ${splineSansMonoFont.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-surface text-on-surface font-body">
        <ApplicationProviders>
          <div className="min-h-screen flex flex-col">
            <SiteHeader />
            <div className="flex-1 flex flex-col">{children}</div>
            <SiteFooter />
          </div>
        </ApplicationProviders>
      </body>
    </html>
  );
}
