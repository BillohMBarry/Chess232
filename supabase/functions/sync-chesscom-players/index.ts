// Supabase Edge Function: Serial Batched Chess.com Synchronization Worker
// Deploy with: supabase functions deploy sync-chesscom-players --no-verify-jwt
// Required Edge Function Secrets:
// - SUPABASE_URL
// - SUPABASE_SERVICE_ROLE_KEY (or SUPABASE_SECRET_KEY)
// - CHESSCOM_USER_AGENT (e.g. "Chess232/1.0 (contact@chess232.sl)")

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";

type SupportedTimeControl = "rapid" | "blitz" | "bullet";

interface VerifiedPlayerSyncRow {
  id: number;
  chesscom_username: string;
  profile_etag: string | null;
  stats_etag: string | null;
}

interface ChesscomArchiveGame {
  url?: string;
  end_time?: number;
  rated?: boolean;
  time_class?: string;
  time_control?: string;
  white?: { username?: string; rating?: number; result?: string };
  black?: { username?: string; rating?: number; result?: string };
}

const SUPPORTED_TIME_CONTROLS: SupportedTimeControl[] = [
  "rapid",
  "blitz",
  "bullet",
];

const WIN_RESULT_CODES = new Set(["win"]);
const DRAW_RESULT_CODES = new Set([
  "agreed",
  "repetition",
  "stalemate",
  "insufficient",
  "50move",
  "timevsinsufficient",
]);

function sleepMilliseconds(durationMilliseconds: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, durationMilliseconds));
}

function classifyChesscomResult(rawResultCode: string | undefined): "win" | "draw" | "loss" {
  if (!rawResultCode) {
    return "loss";
  }

  if (WIN_RESULT_CODES.has(rawResultCode)) {
    return "win";
  }

  if (DRAW_RESULT_CODES.has(rawResultCode)) {
    return "draw";
  }

  return "loss";
}

function formatTimeControlDetail(rawTimeControl: string | undefined): string {
  if (!rawTimeControl) {
    return "Standard";
  }

  const [baseSecondsText, incrementText] = rawTimeControl.split("+");
  const baseSeconds = Number(baseSecondsText);
  if (!Number.isFinite(baseSeconds) || baseSeconds <= 0) {
    return rawTimeControl;
  }

  const baseMinutes = Math.round(baseSeconds / 60);
  const incrementSeconds = Number(incrementText ?? "0");
  return `${baseMinutes}+${Number.isFinite(incrementSeconds) ? incrementSeconds : 0}`;
}

async function fetchChesscomJsonWithRetry(
  endpointUrl: string,
  userAgentHeader: string,
  previousEtag?: string | null
): Promise<{ status: number; etag: string | null; body: Record<string, unknown> | null }> {
  const maxAttempts = 3;

  for (let attemptNumber = 1; attemptNumber <= maxAttempts; attemptNumber += 1) {
    const requestHeaders: Record<string, string> = {
      "User-Agent": userAgentHeader,
      Accept: "application/json",
    };

    if (previousEtag) {
      requestHeaders["If-None-Match"] = previousEtag;
    }

    const response = await fetch(endpointUrl, { headers: requestHeaders });

    if (response.status === 304) {
      return {
        status: 304,
        etag: response.headers.get("etag") ?? previousEtag ?? null,
        body: null,
      };
    }

    if (response.status === 429 && attemptNumber < maxAttempts) {
      await sleepMilliseconds(1000 * attemptNumber * 2);
      continue;
    }

    if (!response.ok) {
      return {
        status: response.status,
        etag: null,
        body: null,
      };
    }

    const parsedBody = (await response.json()) as Record<string, unknown>;
    return {
      status: response.status,
      etag: response.headers.get("etag"),
      body: parsedBody,
    };
  }

  return { status: 429, etag: null, body: null };
}

function getTargetArchiveYearMonths(referenceDate: Date): Array<{ year: number; month: string }> {
  const currentYear = referenceDate.getUTCFullYear();
  const currentMonth = referenceDate.getUTCMonth() + 1;
  const archiveMonths = [
    {
      year: currentYear,
      month: String(currentMonth).padStart(2, "0"),
    },
  ];

  // Also check previous month during the first 3 days of a new month
  if (referenceDate.getUTCDate() <= 3) {
    const previousMonthDate = new Date(Date.UTC(currentYear, currentMonth - 2, 1));
    archiveMonths.unshift({
      year: previousMonthDate.getUTCFullYear(),
      month: String(previousMonthDate.getUTCMonth() + 1).padStart(2, "0"),
    });
  }

  return archiveMonths;
}

Deno.serve(async (incomingRequest: Request) => {
  if (incomingRequest.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: { "Content-Type": "application/json" },
    });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const supabaseSecretKey =
    Deno.env.get("SUPABASE_SECRET_KEY") ?? Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const chesscomUserAgent =
    Deno.env.get("CHESSCOM_USER_AGENT") ?? "Chess232/1.0 (contact@chess232.sl)";

  if (!supabaseUrl || !supabaseSecretKey) {
    return new Response(JSON.stringify({ error: "Missing Supabase environment secrets" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }

  const authorizationHeader = incomingRequest.headers.get("Authorization") ?? "";
  if (authorizationHeader !== `Bearer ${supabaseSecretKey}`) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }

  let requestedBatchSize = 20;
  let triggerSource = "pg_cron";
  try {
    const requestPayload = (await incomingRequest.json()) as {
      batchSize?: number;
      triggerSource?: string;
    };
    if (
      typeof requestPayload.batchSize === "number" &&
      requestPayload.batchSize >= 1 &&
      requestPayload.batchSize <= 50
    ) {
      requestedBatchSize = Math.floor(requestPayload.batchSize);
    }
    if (
      requestPayload.triggerSource === "pg_cron" ||
      requestPayload.triggerSource === "admin_manual"
    ) {
      triggerSource = requestPayload.triggerSource;
    }
  } catch {
    // Use defaults if request body is empty
  }

  const supabaseAdminClient = createClient(supabaseUrl, supabaseSecretKey, {
    auth: { persistSession: false },
  });

  const startedAtIso = new Date().toISOString();
  const sixHoursAgoIso = new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString();

  const { data: playersToSync, error: playersQueryError } = await supabaseAdminClient
    .from("players")
    .select("id, chesscom_username, profile_etag, stats_etag")
    .eq("account_status", "verified")
    .or(`last_synced_at.is.null,last_synced_at.lt.${sixHoursAgoIso}`)
    .order("last_synced_at", { ascending: true, nullsFirst: true })
    .limit(requestedBatchSize);

  if (playersQueryError) {
    return new Response(JSON.stringify({ error: playersQueryError.message }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }

  const verifiedPlayersList = (playersToSync ?? []) as VerifiedPlayerSyncRow[];
  let playersUpdatedCount = 0;
  let totalGamesImportedCount = 0;
  const errorMessages: string[] = [];

  for (const playerRow of verifiedPlayersList) {
    try {
      const encodedUsername = encodeURIComponent(playerRow.chesscom_username);

      const profileResponse = await fetchChesscomJsonWithRetry(
        `https://api.chess.com/pub/player/${encodedUsername}`,
        chesscomUserAgent,
        playerRow.profile_etag
      );
      await sleepMilliseconds(300);

      const statsResponse = await fetchChesscomJsonWithRetry(
        `https://api.chess.com/pub/player/${encodedUsername}/stats`,
        chesscomUserAgent,
        playerRow.stats_etag
      );
      await sleepMilliseconds(300);

      const playerUpdatePayload: Record<string, unknown> = {
        last_synced_at: new Date().toISOString(),
      };

      if (profileResponse.status === 200 && profileResponse.body) {
        playerUpdatePayload.avatar_url =
          typeof profileResponse.body.avatar === "string"
            ? profileResponse.body.avatar
            : null;
        playerUpdatePayload.chesscom_title =
          typeof profileResponse.body.title === "string"
            ? profileResponse.body.title
            : null;
        playerUpdatePayload.profile_etag = profileResponse.etag;
      }

      if (statsResponse.status === 200) {
        playerUpdatePayload.stats_etag = statsResponse.etag;
      }

      await supabaseAdminClient
        .from("players")
        .update(playerUpdatePayload)
        .eq("id", playerRow.id);

      const targetArchiveMonths = getTargetArchiveYearMonths(new Date());
      const importedGameRows: Array<Record<string, unknown>> = [];

      for (const archiveMonth of targetArchiveMonths) {
        const archiveResponse = await fetchChesscomJsonWithRetry(
          `https://api.chess.com/pub/player/${encodedUsername}/games/${archiveMonth.year}/${archiveMonth.month}`,
          chesscomUserAgent
        );
        await sleepMilliseconds(300);

        if (archiveResponse.status === 200 && archiveResponse.body) {
          const gamesArray = Array.isArray(archiveResponse.body.games)
            ? (archiveResponse.body.games as ChesscomArchiveGame[])
            : [];

          for (const gameRecord of gamesArray) {
            if (!gameRecord.rated || !gameRecord.url || !gameRecord.end_time) {
              continue;
            }

            const timeClass = gameRecord.time_class;
            if (
              timeClass !== "rapid" &&
              timeClass !== "blitz" &&
              timeClass !== "bullet"
            ) {
              continue;
            }

            const whiteUsernameLower = gameRecord.white?.username?.toLowerCase();
            const isPlayerWhite = whiteUsernameLower === playerRow.chesscom_username;
            const playerSide = isPlayerWhite ? gameRecord.white : gameRecord.black;
            const opponentSide = isPlayerWhite ? gameRecord.black : gameRecord.white;

            if (!playerSide || !opponentSide?.username) {
              continue;
            }

            importedGameRows.push({
              player_id: playerRow.id,
              chesscom_game_url: gameRecord.url,
              time_control: timeClass,
              time_class_detail: formatTimeControlDetail(gameRecord.time_control),
              player_color: isPlayerWhite ? "white" : "black",
              opponent_username: opponentSide.username,
              opponent_rating:
                typeof opponentSide.rating === "number" ? opponentSide.rating : null,
              player_rating_after:
                typeof playerSide.rating === "number" ? playerSide.rating : null,
              rating_delta: null,
              game_result: classifyChesscomResult(playerSide.result),
              played_at: new Date(gameRecord.end_time * 1000).toISOString(),
            });
          }
        }
      }

      if (importedGameRows.length > 0) {
        await supabaseAdminClient
          .from("player_games")
          .upsert(importedGameRows, {
            onConflict: "player_id,chesscom_game_url",
            ignoreDuplicates: true,
          });
        totalGamesImportedCount += importedGameRows.length;
      }

      const thirtyDaysAgoIso = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
      const sevenDaysAgoMs = Date.now() - 7 * 24 * 60 * 60 * 1000;

      const { data: recentStoredGames } = await supabaseAdminClient
        .from("player_games")
        .select("time_control, player_rating_after, game_result, played_at")
        .eq("player_id", playerRow.id)
        .gte("played_at", thirtyDaysAgoIso)
        .order("played_at", { ascending: true });

      const todaySnapshotDate = new Date().toISOString().slice(0, 10);

      for (const timeControl of SUPPORTED_TIME_CONTROLS) {
        const statsKey = `chess_${timeControl}`;
        const statsSection =
          statsResponse.status === 200 && statsResponse.body
            ? (statsResponse.body[statsKey] as Record<string, unknown> | undefined)
            : undefined;

        const controlGames = (recentStoredGames ?? []).filter(
          (storedGame) => storedGame.time_control === timeControl
        );

        let currentWinStreak = 0;
        for (let index = controlGames.length - 1; index >= 0; index -= 1) {
          if (controlGames[index].game_result === "win") {
            currentWinStreak += 1;
          } else {
            break;
          }
        }

        const gamesInLastSevenDays = controlGames.filter(
          (storedGame) => new Date(storedGame.played_at).getTime() >= sevenDaysAgoMs
        );
        const earliestSevenDayRating = gamesInLastSevenDays[0]?.player_rating_after;
        const latestSevenDayRating =
          gamesInLastSevenDays[gamesInLastSevenDays.length - 1]?.player_rating_after;
        const computedSevenDayDelta =
          typeof earliestSevenDayRating === "number" &&
          typeof latestSevenDayRating === "number"
            ? latestSevenDayRating - earliestSevenDayRating
            : 0;

        if (statsSection) {
          const lastObject = statsSection.last as { rating?: number } | undefined;
          const bestObject = statsSection.best as { rating?: number } | undefined;
          const recordObject = statsSection.record as
            | { win?: number; draw?: number; loss?: number }
            | undefined;

          const currentRating =
            typeof lastObject?.rating === "number" ? lastObject.rating : null;
          const peakRating =
            typeof bestObject?.rating === "number"
              ? bestObject.rating
              : currentRating;
          const winsCount = recordObject?.win ?? 0;
          const drawsCount = recordObject?.draw ?? 0;
          const lossesCount = recordObject?.loss ?? 0;

          await supabaseAdminClient.from("player_ratings").upsert(
            {
              player_id: playerRow.id,
              time_control: timeControl,
              current_rating: currentRating,
              peak_rating: peakRating,
              rating_change_7d: computedSevenDayDelta,
              wins_count: winsCount,
              draws_count: drawsCount,
              losses_count: lossesCount,
              total_games_count: winsCount + drawsCount + lossesCount,
              games_last_30_days: controlGames.length,
              current_win_streak: currentWinStreak,
            },
            { onConflict: "player_id,time_control" }
          );

          if (currentRating !== null) {
            await supabaseAdminClient.from("rating_snapshots").upsert(
              {
                player_id: playerRow.id,
                time_control: timeControl,
                snapshot_date: todaySnapshotDate,
                rating: currentRating,
              },
              { onConflict: "player_id,time_control,snapshot_date" }
            );
          }
        }
      }

      playersUpdatedCount += 1;
    } catch (syncError) {
      const formattedMessage =
        syncError instanceof Error ? syncError.message : "Unknown sync error";
      errorMessages.push(`${playerRow.chesscom_username}: ${formattedMessage}`);
    }
  }

  const runStatus =
    errorMessages.length === 0
      ? "success"
      : playersUpdatedCount > 0
        ? "partial"
        : "failed";

  await supabaseAdminClient.from("sync_logs").insert({
    trigger_source: triggerSource,
    run_status: runStatus,
    players_processed_count: verifiedPlayersList.length,
    players_updated_count: playersUpdatedCount,
    games_imported_count: totalGamesImportedCount,
    error_count: errorMessages.length,
    error_summary: errorMessages.length > 0 ? errorMessages.slice(0, 5).join(" | ") : null,
    started_at: startedAtIso,
    completed_at: new Date().toISOString(),
  });

  return new Response(
    JSON.stringify({
      runStatus,
      playersProcessedCount: verifiedPlayersList.length,
      playersUpdatedCount,
      totalGamesImportedCount,
      errorCount: errorMessages.length,
    }),
    {
      status: 200,
      headers: { "Content-Type": "application/json" },
    }
  );
});
