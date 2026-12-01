import {
  formatChesscomHandle,
  formatIntegerCount,
  formatRatingNumber,
} from "@/lib/format/formatPlayerDisplay";
import type { CommunityStatisticsSummary } from "@/types/leaderboard";
import "./CommunityStatsStrip.css";

interface CommunityStatsStripProperties {
  statistics: CommunityStatisticsSummary;
}

interface CommunityStatisticItem {
  identifier: string;
  label: string;
  formattedValue: string;
  valueColorClassName: string;
  secondaryCaption: string;
  secondaryCaptionClassName: string;
}

function buildCommunityStatisticItems(
  statistics: CommunityStatisticsSummary
): CommunityStatisticItem[] {
  return [
    {
      identifier: "registered-players",
      label: "Registered Players",
      formattedValue: formatIntegerCount(statistics.registeredPlayersCount),
      valueColorClassName: "text-on-surface",
      secondaryCaption: statistics.isSampleData
        ? "Local & diaspora (preview)"
        : "Verified local & diaspora",
      secondaryCaptionClassName: "font-body type-body-sm",
    },
    {
      identifier: "highest-rapid-rating",
      label: "Highest Rapid Rating",
      formattedValue: formatRatingNumber(statistics.highestRapidRating),
      valueColorClassName: "text-primary",
      secondaryCaption: statistics.highestRapidHolderUsername
        ? formatChesscomHandle(statistics.highestRapidHolderUsername)
        : "No rated players yet",
      secondaryCaptionClassName: "font-mono type-mono-sm",
    },
    {
      identifier: "games-tracked",
      label: "Games Tracked",
      formattedValue: formatIntegerCount(statistics.totalGamesTrackedCount),
      valueColorClassName: "text-on-surface",
      secondaryCaption: "Synced via Chess.com",
      secondaryCaptionClassName: "font-body type-body-sm",
    },
    {
      identifier: "active-players-thirty-days",
      label: "Active Players (30d)",
      formattedValue: formatIntegerCount(
        statistics.activePlayersThirtyDaysCount
      ),
      valueColorClassName: "text-on-surface",
      secondaryCaption: statistics.isSampleData
        ? "Sample community preview"
        : "Completed rated games",
      secondaryCaptionClassName: "font-body type-body-sm",
    },
  ];
}

function renderStatisticMarqueeItems(
  communityStatisticItems: CommunityStatisticItem[],
  groupKeyPrefix: string
) {
  return communityStatisticItems.map((statisticItem) => (
    <li
      key={`${groupKeyPrefix}-${statisticItem.identifier}`}
      className="community-stats-marquee-item shrink-0"
    >
      <span className="community-stats-marquee-dot" aria-hidden="true" />
      <span className="font-mono type-mono-sm uppercase tracking-[0.09em] text-on-surface-variant">
        {statisticItem.label}
      </span>
      <span
        className={`font-mono text-[1rem] md:text-[1.125rem] leading-none font-semibold tabular-nums ${statisticItem.valueColorClassName}`}
      >
        {statisticItem.formattedValue}
      </span>
      <span
        className={`${statisticItem.secondaryCaptionClassName} text-on-surface-variant`}
      >
        {statisticItem.secondaryCaption}
      </span>
    </li>
  ));
}

export function CommunityStatsStrip({
  statistics,
}: CommunityStatsStripProperties) {
  const communityStatisticItems = buildCommunityStatisticItems(statistics);

  return (
    <section className="community-stats-strip-shell border-b border-outline-variant bg-surface-container">
      <h2 className="sr-only">Community statistics</h2>

      <div className="community-stats-strip-inner">
        <div className="community-stats-marquee-viewport">
          <div
            className="marquee-track flex whitespace-nowrap community-stats-marquee-track"
            data-community-stats-track="true"
          >
            <div className="community-stats-marquee-half">
              <ul role="list" className="community-stats-marquee-list">
                {renderStatisticMarqueeItems(
                  communityStatisticItems,
                  "primary"
                )}
              </ul>

              <ul
                aria-hidden="true"
                className="community-stats-marquee-list community-stats-marquee-clone"
              >
                {renderStatisticMarqueeItems(
                  communityStatisticItems,
                  "primary-repeat"
                )}
              </ul>
            </div>

            <div
              aria-hidden="true"
              className="community-stats-marquee-half community-stats-marquee-clone"
            >
              <ul className="community-stats-marquee-list">
                {renderStatisticMarqueeItems(
                  communityStatisticItems,
                  "loop-first"
                )}
              </ul>

              <ul className="community-stats-marquee-list">
                {renderStatisticMarqueeItems(
                  communityStatisticItems,
                  "loop-second"
                )}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
