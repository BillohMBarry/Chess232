import {
  formatChesscomHandle,
  formatIntegerCount,
  formatRatingNumber,
} from "@/lib/format/formatPlayerDisplay";
import type { CommunityStatisticsSummary } from "@/types/leaderboard";

export type HeroStatisticIconVariant = "community" | "rating" | "players";

export interface HeroStatisticCardItem {
  identifier: string;
  accessibleTitle: string;
  formattedValue: string;
  caption: string;
  iconVariant: HeroStatisticIconVariant;
  sparklinePath: string;
  sparklineFillPath: string;
}

export const DEFAULT_HERO_COMMUNITY_STATISTICS: CommunityStatisticsSummary = {
  registeredPlayersCount: 8,
  highestRapidRating: 2148,
  highestRapidHolderUsername: "AnsuSL_232",
  totalGamesTrackedCount: 7534,
  activePlayersThirtyDaysCount: 8,
  lastSyncedAt: null,
  isSampleData: true,
};

export function buildHeroStatisticCardItems(
  communityStatistics: CommunityStatisticsSummary
): HeroStatisticCardItem[] {
  const highestRapidHolderCaption =
    communityStatistics.highestRapidHolderUsername
      ? `Top Rapid · ${formatChesscomHandle(communityStatistics.highestRapidHolderUsername)}`
      : "Top national Rapid rating";

  const registeredPlayersCaption = communityStatistics.isSampleData
    ? "Registered players · Preview"
    : "Verified Sierra Leone players";

  return [
    {
      identifier: "games-tracked",
      accessibleTitle: "Games tracked",
      formattedValue: formatIntegerCount(
        communityStatistics.totalGamesTrackedCount
      ),
      caption: "Synced via Chess.com",
      iconVariant: "community",
      sparklinePath: "M2 27 C12 25, 16 19, 26 20 C35 21, 41 12, 50 11 L58 5",
      sparklineFillPath:
        "M2 27 C12 25, 16 19, 26 20 C35 21, 41 12, 50 11 L58 5 L58 30 L2 30 Z",
    },
    {
      identifier: "highest-rapid-rating",
      accessibleTitle: "Highest Rapid rating",
      formattedValue: formatRatingNumber(communityStatistics.highestRapidRating),
      caption: highestRapidHolderCaption,
      iconVariant: "rating",
      sparklinePath: "M2 26 C14 23, 21 22, 31 16 C40 11, 47 12, 58 5",
      sparklineFillPath:
        "M2 26 C14 23, 21 22, 31 16 C40 11, 47 12, 58 5 L58 30 L2 30 Z",
    },
    {
      identifier: "registered-players",
      accessibleTitle: "Registered community players",
      formattedValue: formatIntegerCount(
        communityStatistics.registeredPlayersCount
      ),
      caption: registeredPlayersCaption,
      iconVariant: "players",
      sparklinePath: "M2 27 C13 26, 22 21, 32 18 C42 15, 49 10, 58 6",
      sparklineFillPath:
        "M2 27 C13 26, 22 21, 32 18 C42 15, 49 10, 58 6 L58 30 L2 30 Z",
    },
  ];
}
