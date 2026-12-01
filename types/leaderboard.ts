import type { ChessTimeControl, PlayerRegionType } from "@/types/chess";

export type LeaderboardLocationFilter = "all" | PlayerRegionType;

export type LeaderboardRatingRangeFilter =
  | "all"
  | "2000+"
  | "1800-1999"
  | "under-1800";

export type LeaderboardSortOption = "rating-desc" | "rating-asc";

export interface LeaderboardQueryFilters {
  timeControl: ChessTimeControl;
  searchQuery: string;
  locationFilter: LeaderboardLocationFilter;
  ratingRangeFilter: LeaderboardRatingRangeFilter;
  sortOrder: LeaderboardSortOption;
  pageNumber: number;
  pageSize: number;
}

export interface LeaderboardEntry {
  playerId: number;
  nationalRank: number;
  fullName: string;
  chesscomUsername: string;
  chesscomDisplayUsername: string;
  city: string;
  regionType: PlayerRegionType;
  avatarUrl: string | null;
  chesscomTitle: string | null;
  timeControl: ChessTimeControl;
  currentRating: number;
  ratingChangeSevenDays: number;
  totalGamesCount: number;
  winPercentage: number;
}

export interface PaginatedLeaderboardResult {
  entries: LeaderboardEntry[];
  totalFilteredCount: number;
  totalVerifiedPlayersCount: number;
  pageNumber: number;
  pageSize: number;
  totalPages: number;
  lastSyncedAt: string | null;
  isSampleData: boolean;
}

export interface CommunityStatisticsSummary {
  registeredPlayersCount: number;
  highestRapidRating: number | null;
  highestRapidHolderUsername: string | null;
  totalGamesTrackedCount: number;
  activePlayersThirtyDaysCount: number;
  lastSyncedAt: string | null;
  isSampleData: boolean;
}
