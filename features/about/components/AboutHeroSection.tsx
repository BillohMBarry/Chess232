import { Suspense } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PageContainer } from "@/components/layout/PageContainer";
import { SyncStatusBadge } from "@/components/shared/SyncStatusBadge";
import { Skeleton } from "@/components/ui/skeleton";
import { getCommunityStatistics } from "@/lib/data/communityStatsQueries";
import {
  ABOUT_SECTION_JUMP_LINKS,
  buildAboutCommunityDossierMetrics,
} from "@/features/about/components/aboutPageContent";

function AboutLiveDossierMetricsSkeleton() {
  return (
    <div className="about-dossier-body" aria-busy="true" aria-live="polite">
      <div className="about-dossier-metrics-grid">
        <div className="about-dossier-metric-cell">
          <Skeleton className="h-3 w-20 bg-surface-container-high mb-2" />
          <Skeleton className="h-7 w-14 bg-surface-container-high mb-1.5" />
          <Skeleton className="h-3 w-24 bg-surface-container-high" />
        </div>
        <div className="about-dossier-metric-cell">
          <Skeleton className="h-3 w-20 bg-surface-container-high mb-2" />
          <Skeleton className="h-7 w-16 bg-surface-container-high mb-1.5" />
          <Skeleton className="h-3 w-24 bg-surface-container-high" />
        </div>
        <div className="about-dossier-metric-cell">
          <Skeleton className="h-3 w-20 bg-surface-container-high mb-2" />
          <Skeleton className="h-7 w-16 bg-surface-container-high mb-1.5" />
          <Skeleton className="h-3 w-24 bg-surface-container-high" />
        </div>
        <div className="about-dossier-metric-cell">
          <Skeleton className="h-3 w-20 bg-surface-container-high mb-2" />
          <Skeleton className="h-7 w-12 bg-surface-container-high mb-1.5" />
          <Skeleton className="h-3 w-24 bg-surface-container-high" />
        </div>
      </div>

      <div className="about-dossier-footer">
        <Skeleton className="h-7 w-44 rounded-[6px] bg-surface-container-high" />
      </div>
    </div>
  );
}

async function AboutLiveDossierMetrics() {
  const communityStatistics = await getCommunityStatistics();
  const dossierMetrics = buildAboutCommunityDossierMetrics(communityStatistics);

  return (
    <div className="about-dossier-body">
      <dl className="about-dossier-metrics-grid">
        {dossierMetrics.map((metricItem) => (
          <div
            key={metricItem.identifier}
            className="about-dossier-metric-cell"
          >
            <dt className="about-dossier-metric-label">{metricItem.label}</dt>
            <dd
              className={
                metricItem.isHighlighted
                  ? "about-dossier-metric-value about-dossier-metric-value-highlight"
                  : "about-dossier-metric-value"
              }
            >
              {metricItem.formattedValue}
            </dd>
            <dd className="about-dossier-metric-caption">
              {metricItem.caption}
            </dd>
          </div>
        ))}
      </dl>

      <div className="about-dossier-footer">
        <SyncStatusBadge
          lastSyncedAt={communityStatistics.lastSyncedAt}
          className="bg-surface-container-low"
        />
        <span className="about-dossier-source-note">Chess.com PubAPI</span>
      </div>
    </div>
  );
}

export function AboutHeroSection() {
  return (
    <section className="about-hero-section">
      <PageContainer>
        <div className="about-hero-grid">
          <div className="about-hero-editorial-column">
            <div className="about-eyebrow-pill">
              <span className="about-eyebrow-dot-halo" aria-hidden="true">
                <span className="about-eyebrow-dot-core" />
              </span>
              <span className="about-eyebrow-label">
                Salone Chess · +232 National Directory
              </span>
            </div>

            <h1 className="about-hero-headline">
              One board for every Sierra Leonean player.
            </h1>

            <p className="about-hero-lead">
              Chess232 is Sierra Leone&apos;s unified national leaderboard and
              verified player directory—connecting players across Freetown, the
              provinces, and the global diaspora through official{" "}
              <strong className="font-semibold text-on-surface">
                Chess.com
              </strong>{" "}
              ratings.
            </p>

            <div className="about-hero-actions">
              <Link href="/join" className="about-primary-pill-cta">
                <span className="about-cta-label">Claim Your Handle</span>
                <ArrowRight
                  className="size-4 about-cta-arrow"
                  aria-hidden="true"
                />
              </Link>
              <Link href="/leaderboard" className="about-secondary-pill-cta">
                <span className="about-cta-label">Explore Leaderboard</span>
              </Link>
            </div>

            <nav
              aria-label="About page sections"
              className="about-jump-navigation"
            >
              <span className="about-jump-prefix" aria-hidden="true">
                On this page
              </span>
              <ul className="about-jump-link-list">
                {ABOUT_SECTION_JUMP_LINKS.map((jumpLinkItem) => (
                  <li key={jumpLinkItem.identifier}>
                    <a href={jumpLinkItem.href} className="about-jump-link">
                      {jumpLinkItem.label}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          </div>

          <aside
            aria-label="Chess232 live community dossier"
            className="about-dossier-card"
          >
            <div className="about-dossier-header">
              <div className="about-dossier-board-strip" aria-hidden="true" />
              <div className="about-dossier-header-content">
                <div className="about-dossier-coordinate-row">
                  <span className="about-dossier-mono-tag">
                    A1 — H8 · NATIONAL LEDGER
                  </span>
                  <span className="about-dossier-code-badge">+232</span>
                </div>
                <div className="about-dossier-monogram-row">
                  <span className="about-dossier-monogram" aria-hidden="true">
                    232
                  </span>
                  <div className="about-dossier-monogram-copy">
                    <p className="about-dossier-title">Salone Chess Index</p>
                    <p className="about-dossier-subtitle">
                      Live verified snapshot synchronized from Chess.com public
                      records.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <Suspense fallback={<AboutLiveDossierMetricsSkeleton />}>
              <AboutLiveDossierMetrics />
            </Suspense>
          </aside>
        </div>
      </PageContainer>
    </section>
  );
}
