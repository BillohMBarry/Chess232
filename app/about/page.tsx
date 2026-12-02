import type { Metadata } from "next";
import { AboutHeroSection } from "@/features/about/components/AboutHeroSection";
import { AboutManifestoBand } from "@/features/about/components/AboutManifestoBand";
import { AboutWorkflowSection } from "@/features/about/components/AboutWorkflowSection";
import { AboutRankingsSection } from "@/features/about/components/AboutRankingsSection";
import { AboutGuidelinesAndFaqSection } from "@/features/about/components/AboutGuidelinesAndFaqSection";
import { AboutClosingCallout } from "@/features/about/components/AboutClosingCallout";
import { createPageSocialMetadata } from "@/lib/seo/siteMetadata";
import "@/features/about/components/AboutPage.css";

export const metadata: Metadata = createPageSocialMetadata({
  title: "About Salone Chess",
  description:
    "Discover the story behind Chess232 (+232), how Sierra Leone's Rapid, Blitz, and Bullet leaderboards sync via the Chess.com Published Data API, and our community guidelines.",
  canonicalPath: "/about",
});

export default function AboutPage() {
  return (
    <main className="about-page-main">
      <AboutHeroSection />
      <AboutManifestoBand />
      <AboutWorkflowSection />
      <AboutRankingsSection />
      <AboutGuidelinesAndFaqSection />
      <AboutClosingCallout />
    </main>
  );
}
