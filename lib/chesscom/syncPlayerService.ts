import "server-only";

import { CHESS_TIME_CONTROLS } from "@/types/chess";
import { createAdminSupabaseServerClient } from "@/lib/supabase/adminServerClient";
import {
  fetchChesscomPlayerProfile,
  fetchChesscomPlayerStats,
  fetchRecentMonthlyGameArchives,
} from "@/lib/chesscom/chesscomApiClient";
import {
  buildDailyRatingSnapshots,
  calculateCurrentWinStreak,
  calculateSevenDayRatingChange,
  countGamesPlayedInLastThirtyDays,
  normalizeArchiveGamesForPlayer,
} from "@/lib/chesscom/ratingAnalyticsCalculator";

export interface SynchronizePlayerOptions {
  maxMonthsToImport: number;
  triggerSource: "onboarding" | "manual_player" | "admin_manual";
  bypassProfileCache?: boolean;
}

export interface SynchronizePlayerSummary {
  gamesImportedCount: number;
  snapshotsSavedCount: number;
  syncedAtIso: string;
}

export async function synchronizePlayerFromChesscom(
  playerId: number,
  normalizedChesscomUsername: string,
  options: SynchronizePlayerOptions
): Promise<SynchronizePlayerSummary> {
  const supabaseAdminClient = createAdminSupabaseServerClient();
  const startedAtIso = new Date().toISOString();

  const { data: existingPlayerRow } = await supabaseAdminClient
    .from("players")
    .select("profile_etag, stats_etag")
    .eq("id", playerId)
    .single();

  const profileResult = await fetchChesscomPlayerProfile(
    normalizedChesscomUsername,
    {
      previousEtag: options.bypassProfileCache
        ? null
        : (existingPlayerRow?.profile_etag ?? null),
      bypassCache: options.bypassProfileCache,
    }
  );

  const statsResult = await fetchChesscomPlayerStats(
    normalizedChesscomUsername,
    options.bypassProfileCache ? null : (existingPlayerRow?.stats_etag ?? null)
  );

  const rawArchiveGames = await fetchRecentMonthlyGameArchives(
    normalizedChesscomUsername,
    options.maxMonthsToImport
  );

  const normalizedGames = normalizeArchiveGamesForPlayer(
    rawArchiveGames,
    normalizedChesscomUsername
  );

  if (normalizedGames.length > 0) {
    const databaseGameRows = normalizedGames.map((gameRecord) => ({
      player_id: playerId,
      chesscom_game_url: gameRecord.chesscomGameUrl,
      time_control: gameRecord.timeControl,
      time_class_detail: gameRecord.timeClassDetail,
      player_color: gameRecord.playerColor,
      opponent_username: gameRecord.opponentUsername,
      opponent_rating: gameRecord.opponentRating,
      player_rating_after: gameRecord.playerRatingAfter,
      rating_delta: gameRecord.ratingDelta,
      game_result: gameRecord.gameResult,
      played_at: gameRecord.playedAtIso,
    }));

    await supabaseAdminClient.from("player_games").upsert(databaseGameRows, {
      onConflict: "player_id,chesscom_game_url",
      ignoreDuplicates: true,
    });
  }

  const dailySnapshots = buildDailyRatingSnapshots(normalizedGames);
  const todaySnapshotDate = new Date().toISOString().slice(0, 10);

  const statsPayload = statsResult.data;
  for (const timeControl of CHESS_TIME_CONTROLS) {
    const statsSectionKey = `chess_${timeControl}` as const;
    const statsSection = statsPayload?.[statsSectionKey];

    const currentRating =
      typeof statsSection?.last?.rating === "number"
        ? statsSection.last.rating
        : null;
    const peakRating =
      typeof statsSection?.best?.rating === "number"
        ? statsSection.best.rating
        : currentRating;
    const winsCount = statsSection?.record?.win ?? 0;
    const drawsCount = statsSection?.record?.draw ?? 0;
    const lossesCount = statsSection?.record?.loss ?? 0;
    const totalGamesCount = winsCount + drawsCount + lossesCount;

    const ratingChangeSevenDays = calculateSevenDayRatingChange(
      normalizedGames,
      timeControl
    );
    const gamesLastThirtyDays = countGamesPlayedInLastThirtyDays(
      normalizedGames,
      timeControl
    );
    const currentWinStreak = calculateCurrentWinStreak(
      normalizedGames,
      timeControl
    );

    if (statsSection) {
      await supabaseAdminClient.from("player_ratings").upsert(
        {
          player_id: playerId,
          time_control: timeControl,
          current_rating: currentRating,
          peak_rating: peakRating,
          rating_change_7d: ratingChangeSevenDays,
          wins_count: winsCount,
          draws_count: drawsCount,
          losses_count: lossesCount,
          total_games_count: totalGamesCount,
          games_last_30_days: gamesLastThirtyDays,
          current_win_streak: currentWinStreak,
        },
        { onConflict: "player_id,time_control" }
      );

      if (currentRating !== null) {
        dailySnapshots.push({
          timeControl,
          snapshotDate: todaySnapshotDate,
          rating: currentRating,
        });
      }
    }
  }

  // Deduplicate snapshots by timeControl + date (keeping the latest value)
  const deduplicatedSnapshotsMap = new Map<
    string,
    {
      player_id: number;
      time_control: string;
      snapshot_date: string;
      rating: number;
    }
  >();

  for (const snapshot of dailySnapshots) {
    const snapshotKey = `${snapshot.timeControl}:${snapshot.snapshotDate}`;
    deduplicatedSnapshotsMap.set(snapshotKey, {
      player_id: playerId,
      time_control: snapshot.timeControl,
      snapshot_date: snapshot.snapshotDate,
      rating: snapshot.rating,
    });
  }

  const snapshotRowsToUpsert = Array.from(deduplicatedSnapshotsMap.values());
  if (snapshotRowsToUpsert.length > 0) {
    await supabaseAdminClient
      .from("rating_snapshots")
      .upsert(snapshotRowsToUpsert, {
        onConflict: "player_id,time_control,snapshot_date",
      });
  }

  const syncedAtIso = new Date().toISOString();
  const playerUpdateFields: Record<string, unknown> = {
    last_synced_at: syncedAtIso,
  };

  if (options.triggerSource === "manual_player") {
    playerUpdateFields.last_manual_sync_at = syncedAtIso;
  }

  if (profileResult.status === 200 && profileResult.data) {
    playerUpdateFields.avatar_url = profileResult.data.avatar ?? null;
    playerUpdateFields.chesscom_title = profileResult.data.title ?? null;
    playerUpdateFields.chesscom_profile_url = profileResult.data.url;
    playerUpdateFields.profile_etag = profileResult.etag;

    if (typeof profileResult.data.joined === "number") {
      playerUpdateFields.chesscom_joined_at = new Date(
        profileResult.data.joined * 1000
      ).toISOString();
    }
  }

  if (statsResult.status === 200) {
    playerUpdateFields.stats_etag = statsResult.etag;
  }

  await supabaseAdminClient
    .from("players")
    .update(playerUpdateFields)
    .eq("id", playerId);

  await supabaseAdminClient.from("sync_logs").insert({
    trigger_source: options.triggerSource,
    run_status: "success",
    players_processed_count: 1,
    players_updated_count: 1,
    games_imported_count: normalizedGames.length,
    error_count: 0,
    started_at: startedAtIso,
    completed_at: syncedAtIso,
  });

  return {
    gamesImportedCount: normalizedGames.length,
    snapshotsSavedCount: snapshotRowsToUpsert.length,
    syncedAtIso,
  };
}
