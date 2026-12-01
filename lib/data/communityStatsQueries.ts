import "server-only";

import { cacheLife, cacheTag } from "next/cache";
import { createPublicSupabaseServerClient } from "@/lib/supabase/publicServerClient";
import { getSampleCommunityStatistics } from "@/lib/data/sampleCommunityData";
import type { CommunityStatisticsSummary } from "@/types/leaderboard";

export async function getCommunityStatistics(): Promise<CommunityStatisticsSummary> {
  "use cache";
  cacheLife("minutes");
  cacheTag("community-stats");

  const supabasePublicClient = createPublicSupabaseServerClient();
  if (!supabasePublicClient) {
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
  cacheLife("minutes");
  cacheTag("community-stats");

  const supabasePublicClient = createPublicSupabaseServerClient();
  if (!supabasePublicClient) {
    return getSampleCommunityStatistics().lastSyncedAt;
  }

  const { data: latestSyncRow } = await supabasePublicClient
    .from("sync_logs")
    .select("completed_at")
    .in("run_status", ["success", "partial"])
    .order("completed_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  return latestSyncRow?.completed_at ?? null;
}
