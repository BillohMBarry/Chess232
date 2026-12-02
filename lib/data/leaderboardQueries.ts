import "server-only";

import { cacheLife, cacheTag } from "next/cache";
import { createPublicSupabaseServerClient } from "@/lib/supabase/publicServerClient";
import { escapePostgrestIlikePattern } from "@/lib/security/sanitizeInput";
import {
  getSampleFeaturedLeaderboard,
  getSamplePaginatedLeaderboard,
} from "@/lib/data/sampleCommunityData";
import type { ChessTimeControl, PlayerRegionType } from "@/types/chess";
import type {
  LeaderboardEntry,
  LeaderboardQueryFilters,
  PaginatedLeaderboardResult,
} from "@/types/leaderboard";

interface LeaderboardViewRow {
  player_id: number;
  national_rank: number;
  full_name: string;
  chesscom_username: string;
  chesscom_display_username: string;
  city: string;
  region_type: PlayerRegionType;
  avatar_url: string | null;
  chesscom_title: string | null;
  time_control: ChessTimeControl;
  current_rating: number;
  rating_change_7d: number;
  total_games_count: number;
  win_percentage: number;
}

function mapViewRowToLeaderboardEntry(row: LeaderboardViewRow): LeaderboardEntry {
  return {
    playerId: Number(row.player_id),
    nationalRank: Number(row.national_rank),
    fullName: row.full_name,
    chesscomUsername: row.chesscom_username,
    chesscomDisplayUsername: row.chesscom_display_username,
    city: row.city,
    regionType: row.region_type,
    avatarUrl: row.avatar_url,
    chesscomTitle: row.chesscom_title,
    timeControl: row.time_control,
    currentRating: Number(row.current_rating),
    ratingChangeSevenDays: Number(row.rating_change_7d ?? 0),
    totalGamesCount: Number(row.total_games_count ?? 0),
    winPercentage: Number(row.win_percentage ?? 0),
  };
}

const DEGRADED_LEADERBOARD_CACHE_LIFE = {
  stale: 30,
  revalidate: 10,
  expire: 300,
} as const;

export async function getFeaturedLeaderboardByTimeControl(
  timeControl: ChessTimeControl,
  limitCount = 5
): Promise<{ entries: LeaderboardEntry[]; isSampleData: boolean }> {
  "use cache";
  cacheTag("leaderboard");

  const supabasePublicClient = createPublicSupabaseServerClient();
  if (!supabasePublicClient) {
    cacheLife("minutes");
    return {
      entries: getSampleFeaturedLeaderboard(timeControl, limitCount),
      isSampleData: true,
    };
  }

  const { data: leaderboardRows, error: featuredLeaderboardError } =
    await supabasePublicClient
      .from("national_leaderboard_view")
      .select(
        "player_id, national_rank, full_name, chesscom_username, chesscom_display_username, city, region_type, avatar_url, chesscom_title, time_control, current_rating, rating_change_7d, total_games_count, win_percentage"
      )
      .eq("time_control", timeControl)
      .order("national_rank", { ascending: true })
      .limit(limitCount);

  if (featuredLeaderboardError) {
    console.warn(
      `[getFeaturedLeaderboardByTimeControl] Supabase query failed for "${timeControl}":`,
      featuredLeaderboardError.message
    );
    cacheLife(DEGRADED_LEADERBOARD_CACHE_LIFE);
  } else {
    cacheLife("minutes");
  }

  return {
    entries: ((leaderboardRows ?? []) as LeaderboardViewRow[]).map(
      mapViewRowToLeaderboardEntry
    ),
    isSampleData: false,
  };
}

export async function getPaginatedLeaderboard(
  filters: LeaderboardQueryFilters
): Promise<PaginatedLeaderboardResult> {
  "use cache";
  cacheTag("leaderboard");

  const supabasePublicClient = createPublicSupabaseServerClient();
  if (!supabasePublicClient) {
    cacheLife("minutes");
    return getSamplePaginatedLeaderboard(filters);
  }

  let leaderboardQuery = supabasePublicClient
    .from("national_leaderboard_view")
    .select(
      "player_id, national_rank, full_name, chesscom_username, chesscom_display_username, city, region_type, avatar_url, chesscom_title, time_control, current_rating, rating_change_7d, total_games_count, win_percentage",
      { count: "exact" }
    )
    .eq("time_control", filters.timeControl);

  if (filters.locationFilter !== "all") {
    leaderboardQuery = leaderboardQuery.eq(
      "region_type",
      filters.locationFilter
    );
  }

  if (filters.ratingRangeFilter === "2000+") {
    leaderboardQuery = leaderboardQuery.gte("current_rating", 2000);
  } else if (filters.ratingRangeFilter === "1800-1999") {
    leaderboardQuery = leaderboardQuery
      .gte("current_rating", 1800)
      .lte("current_rating", 1999);
  } else if (filters.ratingRangeFilter === "under-1800") {
    leaderboardQuery = leaderboardQuery.lt("current_rating", 1800);
  }

  const safeSearchTerm = escapePostgrestIlikePattern(
    filters.searchQuery.replace(/^@/, "")
  );
  if (safeSearchTerm.length > 0) {
    leaderboardQuery = leaderboardQuery.or(
      `full_name.ilike.%${safeSearchTerm}%,chesscom_username.ilike.%${safeSearchTerm}%,city.ilike.%${safeSearchTerm}%`
    );
  }

  const isAscendingSort = filters.sortOrder === "rating-asc";
  const rangeStart = (filters.pageNumber - 1) * filters.pageSize;
  const rangeEnd = rangeStart + filters.pageSize - 1;

  leaderboardQuery = leaderboardQuery
    .order("current_rating", { ascending: isAscendingSort })
    .order("total_games_count", { ascending: false })
    .range(rangeStart, rangeEnd);

  const [rowsResult, totalVerifiedResult, latestSyncResult] = await Promise.all([
    leaderboardQuery,
    supabasePublicClient
      .from("national_leaderboard_view")
      .select("player_id", { count: "exact", head: true })
      .eq("time_control", filters.timeControl),
    supabasePublicClient
      .from("sync_logs")
      .select("completed_at")
      .in("run_status", ["success", "partial"])
      .order("completed_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);

  const queryErrors = [
    rowsResult.error,
    totalVerifiedResult.error,
    latestSyncResult.error,
  ].filter((queryError) => queryError !== null && queryError !== undefined);

  if (queryErrors.length > 0) {
    console.warn(
      "[getPaginatedLeaderboard] Supabase query failed; serving degraded leaderboard with short revalidation:",
      queryErrors.map((queryError) => queryError.message).join("; ")
    );
    cacheLife(DEGRADED_LEADERBOARD_CACHE_LIFE);
  } else {
    cacheLife("minutes");
  }

  const totalFilteredCount = rowsResult.count ?? 0;
  const totalPages = Math.max(
    1,
    Math.ceil(totalFilteredCount / filters.pageSize)
  );

  return {
    entries: ((rowsResult.data ?? []) as LeaderboardViewRow[]).map(
      mapViewRowToLeaderboardEntry
    ),
    totalFilteredCount,
    totalVerifiedPlayersCount: totalVerifiedResult.count ?? totalFilteredCount,
    pageNumber: Math.min(filters.pageNumber, totalPages),
    pageSize: filters.pageSize,
    totalPages,
    lastSyncedAt: latestSyncResult.data?.completed_at ?? null,
    isSampleData: false,
  };
}
