import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PageContainer } from "@/components/layout/PageContainer";
import { HeroFloatingStatisticsCard } from "@/features/home/components/HeroFloatingStatisticsCard";
import { DEFAULT_HERO_COMMUNITY_STATISTICS } from "@/features/home/components/heroStatisticCards";
import type { CommunityStatisticsSummary } from "@/types/leaderboard";
import "./HeroSection.css";

interface HeroSectionProperties {
  statistics?: CommunityStatisticsSummary;
}

export function HeroSection({
  statistics = DEFAULT_HERO_COMMUNITY_STATISTICS,
}: HeroSectionProperties) {
  return (
    <section className="hero-section-shell">
      <PageContainer className="hero-foreground-container">
        <div className="hero-editorial-stack">
          <div className="hero-eyebrow-pill">
            <span className="hero-eyebrow-dot-halo" aria-hidden="true">
              <span className="hero-eyebrow-dot-core" />
            </span>
            <span className="hero-eyebrow-label">
              Chess is Better Together
            </span>
          </div>

          <h1 className="hero-display-headline">
            Every move builds our community.
          </h1>

          <p className="hero-supporting-copy">
            Discover Sierra Leone&apos;s chess players, follow their rankings
            and compete for recognition within a growing chess community.
            Connect your existing Chess.com account—play on Chess.com, track
            your national standing on Chess232.
          </p>

          <div className="hero-action-row">
            <Link href="/leaderboard" className="hero-primary-cta">
              <span className="hero-cta-label">Explore Leaderboard</span>
              <ArrowRight
                className="size-4 hero-cta-arrow"
                aria-hidden="true"
              />
            </Link>

            <Link href="/join" className="hero-secondary-cta">
              <span className="hero-cta-label">Join the Community</span>
            </Link>
          </div>

          <div className="hero-proof-anchor">
            <HeroFloatingStatisticsCard statistics={statistics} />
          </div>
        </div>
      </PageContainer>

      <div className="hero-media-backdrop">
        <Image
          src="/images/hero-chess-knight.jpg"
          alt="Carved dark walnut wooden chess knight standing on a forest green and cream tournament chessboard"
          fill
          loading="eager"
          fetchPriority="high"
          sizes="(max-width: 767px) 100vw, 74vw"
          className="hero-media-image"
        />
        <div className="hero-mobile-media-veil" aria-hidden="true" />
      </div>

      <div className="hero-desktop-atmosphere-layer" aria-hidden="true">
        <div className="hero-atmosphere-veil" />
        <div className="hero-top-feather" />
      </div>
    </section>
  );
}
