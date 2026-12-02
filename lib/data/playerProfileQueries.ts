import "server-only";

import { cacheLife, cacheTag } from "next/cache";
import { CHESS_TIME_CONTROLS, type ChessTimeControl } from "@/types/chess";
import type {
  ImportedChessGame,
  PlayerIdentity,
  PlayerProfileData,
  PlayerTimeControlRating,
  RatingHistoryPoint,
} from "@/types/player";
import { createPublicSupabaseServerClient } from "@/lib/supabase/publicServerClient";
import { calculateWinPercentage } from "@/lib/chesscom/ratingAnalyticsCalculator";
import { getSamplePlayerProfileByUsername } from "@/lib/data/sampleCommunityData";

function createEmptyTimeControlRating(
  timeControl: ChessTimeControl
): PlayerTimeControlRating {
  return {
    timeControl,
    currentRating: null,
    peakRating: null,
    ratingChangeSevenDays: 0,
    nationalRank: null,
    winsCount: 0,
    drawsCount: 0,
    lossesCount: 0,
    totalGamesCount: 0,
    gamesLastThirtyDays: 0,
    currentWinStreak: 0,
    winPercentage: 0,
  };
}

const DEGRADED_PLAYER_PROFILE_CACHE_LIFE = {
  stale: 30,
  revalidate: 10,
  expire: 300,
} as const;

export async function getPlayerProfileByUsername(
  requestedUsername: string
): Promise<PlayerProfileData | null> {
  "use cache";
  const normalizedUsername = requestedUsername.trim().toLowerCase().replace(/^@/, "");
  cacheTag("leaderboard");
  cacheTag(`player:${normalizedUsername}`);

  const supabasePublicClient = createPublicSupabaseServerClient();
  if (!supabasePublicClient) {
    cacheLife("minutes");
    return getSamplePlayerProfileByUsername(normalizedUsername);
  }

  const { data: playerRow, error: playerLookupError } =
    await supabasePublicClient
      .from("players")
      .select("*")
      .eq("chesscom_username", normalizedUsername)
      .eq("account_status", "verified")
      .maybeSingle();

  if (playerLookupError) {
    console.warn(
      `[getPlayerProfileByUsername] Supabase player lookup failed for "${normalizedUsername}":`,
      playerLookupError.message
    );
    cacheLife(DEGRADED_PLAYER_PROFILE_CACHE_LIFE);
    return null;
  }

  if (!playerRow) {
    cacheLife("minutes");
    return null;
  }

  const playerId = Number(playerRow.id);

  const [ratingsResult, rankedRowsResult, snapshotsResult, recentGamesResult] =
    await Promise.all([
      supabasePublicClient
        .from("player_ratings")
        .select("*")
        .eq("player_id", playerId),
      supabasePublicClient
        .from("national_leaderboard_view")
        .select("time_control, national_rank")
        .eq("player_id", playerId),
      supabasePublicClient
        .from("rating_snapshots")
        .select("time_control, snapshot_date, rating")
        .eq("player_id", playerId)
        .order("snapshot_date", { ascending: true }),
      supabasePublicClient
        .from("player_games")
        .select("*")
        .eq("player_id", playerId)
        .order("played_at", { ascending: false })
        .limit(20),
    ]);

  const detailQueryErrors = [
    ratingsResult.error,
    rankedRowsResult.error,
    snapshotsResult.error,
    recentGamesResult.error,
  ].filter((queryError) => queryError !== null && queryError !== undefined);

  if (detailQueryErrors.length > 0) {
    console.warn(
      `[getPlayerProfileByUsername] Supabase detail queries failed for "${normalizedUsername}":`,
      detailQueryErrors.map((queryError) => queryError.message).join("; ")
    );
    cacheLife(DEGRADED_PLAYER_PROFILE_CACHE_LIFE);
  } else {
    cacheLife("minutes");
  }

  const nationalRankByControl = new Map<ChessTimeControl, number>();
  for (const rankRow of rankedRowsResult.data ?? []) {
    nationalRankByControl.set(
      rankRow.time_control as ChessTimeControl,
      Number(rankRow.national_rank)
    );
  }

  const ratingsByTimeControl: Record<ChessTimeControl, PlayerTimeControlRating> = {
    rapid: createEmptyTimeControlRating("rapid"),
    blitz: createEmptyTimeControlRating("blitz"),
    bullet: createEmptyTimeControlRating("bullet"),
  };

  let totalWins = 0;
  let totalDraws = 0;
  let totalLosses = 0;
  let longestActiveWinStreak = 0;
  let highestRecordedRating: number | null = null;
  let highestRecordedTimeControl: ChessTimeControl | null = null;

  for (const ratingRow of ratingsResult.data ?? []) {
    const timeControl = ratingRow.time_control as ChessTimeControl;
    const winsCount = Number(ratingRow.wins_count ?? 0);
    const drawsCount = Number(ratingRow.draws_count ?? 0);
    const lossesCount = Number(ratingRow.losses_count ?? 0);
    const totalGamesCount = Number(
      ratingRow.total_games_count ?? winsCount + drawsCount + lossesCount
    );
    const peakRating =
      ratingRow.peak_rating !== null ? Number(ratingRow.peak_rating) : null;
    const currentRating =
      ratingRow.current_rating !== null
        ? Number(ratingRow.current_rating)
        : null;
    const currentWinStreak = Number(ratingRow.current_win_streak ?? 0);

    ratingsByTimeControl[timeControl] = {
      timeControl,
      currentRating,
      peakRating,
      ratingChangeSevenDays: Number(ratingRow.rating_change_7d ?? 0),
      nationalRank: nationalRankByControl.get(timeControl) ?? null,
      winsCount,
      drawsCount,
      lossesCount,
      totalGamesCount,
      gamesLastThirtyDays: Number(ratingRow.games_last_30_days ?? 0),
      currentWinStreak,
      winPercentage: calculateWinPercentage(winsCount, totalGamesCount),
    };

    totalWins += winsCount;
    totalDraws += drawsCount;
    totalLosses += lossesCount;
    longestActiveWinStreak = Math.max(longestActiveWinStreak, currentWinStreak);

    const bestControlRating = peakRating ?? currentRating;
    if (
      bestControlRating !== null &&
      (highestRecordedRating === null || bestControlRating > highestRecordedRating)
    ) {
      highestRecordedRating = bestControlRating;
      highestRecordedTimeControl = timeControl;
    }
  }

  const ratingHistoryByTimeControl: Record<
    ChessTimeControl,
    RatingHistoryPoint[]
  > = {
    rapid: [],
    blitz: [],
    bullet: [],
  };

  for (const snapshotRow of snapshotsResult.data ?? []) {
    const timeControl = snapshotRow.time_control as ChessTimeControl;
    if (CHESS_TIME_CONTROLS.includes(timeControl)) {
      ratingHistoryByTimeControl[timeControl].push({
        snapshotDate: String(snapshotRow.snapshot_date),
        rating: Number(snapshotRow.rating),
      });
    }
  }

  const recentGames: ImportedChessGame[] = (recentGamesResult.data ?? []).map(
    (gameRow) => ({
      gameId: Number(gameRow.id),
      chesscomGameUrl: String(gameRow.chesscom_game_url),
      timeControl: gameRow.time_control as ChessTimeControl,
      timeClassDetail: String(gameRow.time_class_detail),
      playerColor: gameRow.player_color,
      opponentUsername: String(gameRow.opponent_username),
      opponentRating:
        gameRow.opponent_rating !== null
          ? Number(gameRow.opponent_rating)
          : null,
      playerRatingAfter:
        gameRow.player_rating_after !== null
          ? Number(gameRow.player_rating_after)
          : null,
      ratingDelta:
        gameRow.rating_delta !== null ? Number(gameRow.rating_delta) : null,
      gameResult: gameRow.game_result,
      playedAt: String(gameRow.played_at),
    })
  );

  const playerIdentity: PlayerIdentity = {
    playerId,
    clerkUserId: String(playerRow.clerk_user_id),
    chesscomUsername: String(playerRow.chesscom_username),
    chesscomDisplayUsername: String(playerRow.chesscom_display_username),
    fullName: String(playerRow.full_name),
    city: String(playerRow.city),
    regionType: playerRow.region_type,
    avatarUrl: playerRow.avatar_url ?? null,
    chesscomProfileUrl: String(playerRow.chesscom_profile_url),
    chesscomTitle: playerRow.chesscom_title ?? null,
    accountStatus: playerRow.account_status,
    verificationMethod: playerRow.verification_method ?? null,
    verifiedAt: playerRow.verified_at ?? null,
    chesscomJoinedAt: playerRow.chesscom_joined_at ?? null,
    lastSyncedAt: playerRow.last_synced_at ?? null,
    lastManualSyncAt: playerRow.last_manual_sync_at ?? null,
    createdAt: String(playerRow.created_at),
  };

  const totalGamesTracked = totalWins + totalDraws + totalLosses;

  return {
    player: playerIdentity,
    ratingsByTimeControl,
    ratingHistoryByTimeControl,
    performanceSummary: {
      totalGamesTracked,
      totalWins,
      totalDraws,
      totalLosses,
      overallWinPercentage: calculateWinPercentage(totalWins, totalGamesTracked),
      currentWinStreak: longestActiveWinStreak,
      highestRecordedRating,
      highestRecordedTimeControl,
    },
    recentGames,
    isSampleData: false,
  };
}
