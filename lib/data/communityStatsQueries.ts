import "server-only";

import { cacheLife, cacheTag } from "next/cache";
import { createPublicSupabaseServerClient } from "@/lib/supabase/publicServerClient";
import { getSampleCommunityStatistics } from "@/lib/data/sampleCommunityData";
import type { CommunityStatisticsSummary } from "@/types/leaderboard";

const DEGRADED_COMMUNITY_STATS_CACHE_LIFE = {
  stale: 30,
  revalidate: 10,
  expire: 300,
} as const;

export async function getCommunityStatistics(): Promise<CommunityStatisticsSummary> {
  "use cache";
  cacheTag("community-stats");

  const supabasePublicClient = createPublicSupabaseServerClient();
  if (!supabasePublicClient) {
    cacheLife("minutes");
    return getSampleCommunityStatistics();
  }

  const [
    verifiedPlayersResult,
    topRapidLeaderResult,
    ratingAggregatesResult,
    latestSyncLogResult,
  ] = await Promise.all([
    supabasePublicClient
      .from("players")
      .select("id", { count: "exact", head: true })
      .eq("account_status", "verified"),
    supabasePublicClient
      .from("national_leaderboard_view")
      .select("current_rating, chesscom_display_username")
      .eq("time_control", "rapid")
      .order("current_rating", { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabasePublicClient
      .from("national_leaderboard_view")
      .select("player_id, total_games_count, games_last_30_days"),
    supabasePublicClient
      .from("sync_logs")
      .select("completed_at")
      .in("run_status", ["success", "partial"])
      .order("completed_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);

  const queryErrors = [
    verifiedPlayersResult.error,
    topRapidLeaderResult.error,
    ratingAggregatesResult.error,
    latestSyncLogResult.error,
  ].filter((queryError) => queryError !== null && queryError !== undefined);

  if (queryErrors.length > 0) {
    console.warn(
      "[getCommunityStatistics] Supabase query failed; serving degraded statistics with short revalidation:",
      queryErrors.map((queryError) => queryError.message).join("; ")
    );
    cacheLife(DEGRADED_COMMUNITY_STATS_CACHE_LIFE);
  } else {
    cacheLife("minutes");
  }

  const registeredPlayersCount = verifiedPlayersResult.count ?? 0;

  let totalGamesTrackedCount = 0;
  const activePlayerIds = new Set<number>();

  for (const ratingRow of ratingAggregatesResult.data ?? []) {
    totalGamesTrackedCount += Number(ratingRow.total_games_count ?? 0);
    if (Number(ratingRow.games_last_30_days ?? 0) > 0) {
      activePlayerIds.add(Number(ratingRow.player_id));
    }
  }

  return {
    registeredPlayersCount,
    highestRapidRating: topRapidLeaderResult.data?.current_rating ?? null,
    highestRapidHolderUsername:
      topRapidLeaderResult.data?.chesscom_display_username ?? null,
    totalGamesTrackedCount,
    activePlayersThirtyDaysCount: activePlayerIds.size,
    lastSyncedAt: latestSyncLogResult.data?.completed_at ?? null,
    isSampleData: false,
  };
}

export async function getLatestSyncTimestamp(): Promise<string | null> {
  "use cache";
  cacheTag("community-stats");

  const supabasePublicClient = createPublicSupabaseServerClient();
  if (!supabasePublicClient) {
    cacheLife("minutes");
    return getSampleCommunityStatistics().lastSyncedAt;
  }

  const { data: latestSyncRow, error: latestSyncError } =
    await supabasePublicClient
      .from("sync_logs")
      .select("completed_at")
      .in("run_status", ["success", "partial"])
      .order("completed_at", { ascending: false })
      .limit(1)
      .maybeSingle();

  if (latestSyncError) {
    console.warn(
      "[getLatestSyncTimestamp] Supabase query failed; serving fallback timestamp with short revalidation:",
      latestSyncError.message
    );
    cacheLife(DEGRADED_COMMUNITY_STATS_CACHE_LIFE);
  } else {
    cacheLife("minutes");
  }

  return latestSyncRow?.completed_at ?? null;
}
