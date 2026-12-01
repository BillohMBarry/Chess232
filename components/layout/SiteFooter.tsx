import { Suspense } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { FooterWordmark } from "@/components/layout/FooterWordmark";
import { PageContainer } from "@/components/layout/PageContainer";
import {
  BASE_FOOTER_COPYRIGHT_YEAR,
  FOOTER_PRIMARY_ITEMS,
  FOOTER_UTILITY_ITEMS,
  resolveFooterCopyrightYear,
} from "@/components/layout/footerItems";
import { getLatestSyncTimestamp } from "@/lib/data/communityStatsQueries";
import { formatLastSyncedGmtLabel } from "@/lib/format/formatDates";
import "./SiteFooter.css";

async function FooterSyncStatusLabel() {
  const latestSyncTimestamp = await getLatestSyncTimestamp();
  const formattedSyncTimestampLabel =
    formatLastSyncedGmtLabel(latestSyncTimestamp);

  return <span>{formattedSyncTimestampLabel}</span>;
}

async function FooterCopyrightYear() {
  const latestSyncTimestamp = await getLatestSyncTimestamp();
  const footerCopyrightYear = resolveFooterCopyrightYear(latestSyncTimestamp);

  return <>{footerCopyrightYear}</>;
}

export function SiteFooter() {
  return (
    <footer className="site-footer mt-auto">
      <PageContainer className="pb-10 md:pb-12">
        <FooterWordmark brandWordmarkText="CHESS232" />

        <div className="site-footer-main-grid mt-10 md:mt-14 lg:mt-16">
          <nav aria-label="Footer" className="site-footer-navigation-region">
            <ul className="site-footer-navigation-list">
              {FOOTER_PRIMARY_ITEMS.map((footerNavigationItem) => (
                <li
                  key={footerNavigationItem.href}
                  className="site-footer-navigation-item"
                >
                  <Link
                    href={footerNavigationItem.href}
                    className="site-footer-navigation-link"
                  >
                    <span>{footerNavigationItem.label}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="site-footer-action-column">
            <div className="flex items-center">
              <Link href="/join" className="site-footer-cta-link">
                <span className="site-footer-cta-label">Join Community</span>
                <span className="site-footer-cta-icon-tile" aria-hidden="true">
                  <ArrowRight className="size-4 site-footer-cta-arrow" />
                </span>
              </Link>
            </div>

            <div className="site-footer-data-source-block">
              <span className="site-footer-data-source-title">
                Chess.com Public API
              </span>
              <span className="site-footer-sync-status">
                <span className="site-footer-sync-dot" aria-hidden="true" />
                <Suspense fallback={<span>Checking sync status…</span>}>
                  <FooterSyncStatusLabel />
                </Suspense>
              </span>
            </div>
          </div>
        </div>

        <div className="site-footer-origin-statement mt-12 md:mt-16 lg:mt-20 flex flex-col gap-1.5">
          <p className="font-body type-body-sm text-on-primary">
            Rooted in Sierra Leone. Connecting Salone chess players worldwide.
          </p>
          <p className="font-body type-body-sm text-on-primary/80">
            Chess.com is where players play their games. Chess232 synchronizes
            public Chess.com ratings and game records for Sierra Leone&apos;s
            national chess community.
          </p>
        </div>

        <div className="site-footer-colophon mt-10 md:mt-14">
          <p className="site-footer-copyright">
            &copy; CHESS232{" "}
            <Suspense fallback={<>{BASE_FOOTER_COPYRIGHT_YEAR}</>}>
              <FooterCopyrightYear />
            </Suspense>
            . ALL RIGHTS RESERVED.
          </p>

          <nav aria-label="Rankings and resources">
            <ul className="site-footer-utility-list">
              {FOOTER_UTILITY_ITEMS.map((footerUtilityItem, utilityItemIndex) => (
                <li
                  key={footerUtilityItem.href}
                  className="site-footer-utility-item"
                >
                  {utilityItemIndex > 0 ? (
                    <span
                      className="site-footer-utility-separator"
                      aria-hidden="true"
                    >
                      |
                    </span>
                  ) : null}

                  {footerUtilityItem.isExternal ? (
                    <a
                      href={footerUtilityItem.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="site-footer-utility-link"
                    >
                      <span>{footerUtilityItem.label}</span>
                      <span className="sr-only"> (opens in new tab)</span>
                    </a>
                  ) : (
                    <Link
                      href={footerUtilityItem.href}
                      className="site-footer-utility-link"
                    >
                      {footerUtilityItem.label}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </PageContainer>
    </footer>
  );
}
