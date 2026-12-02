import type { Metadata, Viewport } from "next";
import { DM_Sans, Spline_Sans_Mono } from "next/font/google";
import localFont from "next/font/local";
import { Analytics } from "@vercel/analytics/next";
import { ApplicationProviders } from "@/components/providers/ApplicationProviders";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { getApplicationMetadataBaseUrl } from "@/lib/config/environment";
import {
  DEFAULT_OPEN_GRAPH_IMAGE,
  DEFAULT_TWITTER_IMAGE,
  SITE_APPLICATION_NAME,
  SITE_DEFAULT_DESCRIPTION,
  SITE_DEFAULT_TITLE,
  SITE_LOCALE,
  SITE_THEME_COLOR,
  SITE_TITLE_TEMPLATE,
} from "@/lib/seo/siteMetadata";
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

export const viewport: Viewport = {
  themeColor: SITE_THEME_COLOR,
};

export const metadata: Metadata = {
  metadataBase: getApplicationMetadataBaseUrl(),
  applicationName: SITE_APPLICATION_NAME,
  title: {
    default: SITE_DEFAULT_TITLE,
    template: SITE_TITLE_TEMPLATE,
  },
  description: SITE_DEFAULT_DESCRIPTION,
  keywords: [
    "Chess232",
    "Salone Chess",
    "Sierra Leone chess",
    "Sierra Leone chess rankings",
    "Chess.com Sierra Leone",
    "Freetown chess",
  ],
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: SITE_DEFAULT_TITLE,
    description: SITE_DEFAULT_DESCRIPTION,
    url: "/",
    siteName: SITE_APPLICATION_NAME,
    locale: SITE_LOCALE,
    type: "website",
    images: [DEFAULT_OPEN_GRAPH_IMAGE],
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_DEFAULT_TITLE,
    description: SITE_DEFAULT_DESCRIPTION,
    images: [DEFAULT_TWITTER_IMAGE],
  },
  robots: {
    index: true,
    follow: true,
  },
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
        <Analytics />
      </body>
    </html>
  );
}
