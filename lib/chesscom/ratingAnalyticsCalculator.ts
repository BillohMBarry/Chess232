import crypto from "node:crypto";
import type { ChessGameResult, ChessTimeControl } from "@/types/chess";
import type {
  ChesscomRawArchiveGame,
  DailyRatingSnapshotRecord,
  NormalizedPlayerGameRecord,
} from "@/lib/chesscom/chesscomTypes";

const WIN_RESULT_CODES = new Set(["win"]);
const DRAW_RESULT_CODES = new Set([
  "agreed",
  "repetition",
  "stalemate",
  "insufficient",
  "50move",
  "timevsinsufficient",
]);

const VERIFICATION_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function generateAccountVerificationCode(): string {
  const randomBytesBuffer = crypto.randomBytes(6);
  let generatedSuffix = "";

  for (let byteIndex = 0; byteIndex < 6; byteIndex += 1) {
    const alphabetIndex =
      randomBytesBuffer[byteIndex] % VERIFICATION_CODE_ALPHABET.length;
    generatedSuffix += VERIFICATION_CODE_ALPHABET[alphabetIndex];
  }

  return `CHESS232-${generatedSuffix}`;
}

export function doesLocationContainVerificationCode(
  chesscomLocationField: string | null | undefined,
  expectedVerificationCode: string
): boolean {
  if (!chesscomLocationField || !expectedVerificationCode) {
    return false;
  }

  return chesscomLocationField
    .trim()
    .toUpperCase()
    .includes(expectedVerificationCode.trim().toUpperCase());
}

export function classifyChesscomGameResult(
  rawResultCode: string | undefined
): ChessGameResult {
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

export function formatChesscomTimeControlDetail(
  rawTimeControlString: string | undefined
): string {
  if (!rawTimeControlString) {
    return "Standard";
  }

  const [baseSecondsText, incrementText] = rawTimeControlString.split("+");
  const baseSeconds = Number(baseSecondsText);

  if (!Number.isFinite(baseSeconds) || baseSeconds <= 0) {
    return rawTimeControlString;
  }

  const baseMinutes = Math.round(baseSeconds / 60);
  const incrementSeconds = Number(incrementText ?? "0");
  const safeIncrement = Number.isFinite(incrementSeconds) ? incrementSeconds : 0;

  return `${baseMinutes}+${safeIncrement}`;
}

export function calculateWinPercentage(
  winsCount: number,
  totalGamesCount: number
): number {
  if (totalGamesCount <= 0 || winsCount <= 0) {
    return 0;
  }

  return Number(((winsCount / totalGamesCount) * 100).toFixed(1));
}

export function normalizeArchiveGamesForPlayer(
  rawArchiveGames: ChesscomRawArchiveGame[],
  normalizedChesscomUsername: string
): NormalizedPlayerGameRecord[] {
  const targetUsernameLower = normalizedChesscomUsername.toLowerCase();

  const sortedRawGames = [...rawArchiveGames].sort(
    (firstGame, secondGame) =>
      (firstGame.end_time ?? 0) - (secondGame.end_time ?? 0)
  );

  const previousRatingByTimeControl: Partial<Record<ChessTimeControl, number>> =
    {};
  const seenGameUrls = new Set<string>();
  const normalizedGames: NormalizedPlayerGameRecord[] = [];

  for (const rawGame of sortedRawGames) {
    if (!rawGame.rated || !rawGame.url || !rawGame.end_time) {
      continue;
    }

    if (seenGameUrls.has(rawGame.url)) {
      continue;
    }

    const timeClass = rawGame.time_class;
    if (
      timeClass !== "rapid" &&
      timeClass !== "blitz" &&
      timeClass !== "bullet"
    ) {
      continue;
    }

    const whiteUsernameLower = rawGame.white?.username?.toLowerCase();
    const blackUsernameLower = rawGame.black?.username?.toLowerCase();

    const isPlayerWhite = whiteUsernameLower === targetUsernameLower;
    const isPlayerBlack = blackUsernameLower === targetUsernameLower;

    if (!isPlayerWhite && !isPlayerBlack) {
      continue;
    }

    const playerSide = isPlayerWhite ? rawGame.white : rawGame.black;
    const opponentSide = isPlayerWhite ? rawGame.black : rawGame.white;

    if (!playerSide || !opponentSide?.username) {
      continue;
    }

    const playerRatingAfter =
      typeof playerSide.rating === "number" ? playerSide.rating : null;
    const previousRating = previousRatingByTimeControl[timeClass];

    const computedRatingDelta =
      playerRatingAfter !== null && typeof previousRating === "number"
        ? playerRatingAfter - previousRating
        : null;

    if (playerRatingAfter !== null) {
      previousRatingByTimeControl[timeClass] = playerRatingAfter;
    }

    seenGameUrls.add(rawGame.url);

    normalizedGames.push({
      chesscomGameUrl: rawGame.url,
      timeControl: timeClass,
      timeClassDetail: formatChesscomTimeControlDetail(rawGame.time_control),
      playerColor: isPlayerWhite ? "white" : "black",
      opponentUsername: opponentSide.username,
      opponentRating:
        typeof opponentSide.rating === "number" ? opponentSide.rating : null,
      playerRatingAfter,
      ratingDelta: computedRatingDelta,
      gameResult: classifyChesscomGameResult(playerSide.result),
      playedAtIso: new Date(rawGame.end_time * 1000).toISOString(),
    });
  }

  return normalizedGames;
}

export function buildDailyRatingSnapshots(
  normalizedGames: NormalizedPlayerGameRecord[]
): DailyRatingSnapshotRecord[] {
  const latestRatingByKey = new Map<string, DailyRatingSnapshotRecord>();

  const chronologicallySortedGames = [...normalizedGames].sort(
    (firstGame, secondGame) =>
      new Date(firstGame.playedAtIso).getTime() -
      new Date(secondGame.playedAtIso).getTime()
  );

  for (const gameRecord of chronologicallySortedGames) {
    if (gameRecord.playerRatingAfter === null) {
      continue;
    }

    const snapshotDate = gameRecord.playedAtIso.slice(0, 10);
    const snapshotCompositeKey = `${gameRecord.timeControl}:${snapshotDate}`;

    latestRatingByKey.set(snapshotCompositeKey, {
      timeControl: gameRecord.timeControl,
      snapshotDate,
      rating: gameRecord.playerRatingAfter,
    });
  }

  return Array.from(latestRatingByKey.values()).sort((firstItem, secondItem) =>
    firstItem.snapshotDate.localeCompare(secondItem.snapshotDate)
  );
}

export function calculateSevenDayRatingChange(
  normalizedGames: NormalizedPlayerGameRecord[],
  timeControl: ChessTimeControl,
  referenceNowMilliseconds = Date.now()
): number {
  const sevenDaysAgoMilliseconds =
    referenceNowMilliseconds - 7 * 24 * 60 * 60 * 1000;

  const matchingControlGames = normalizedGames
    .filter(
      (gameRecord) =>
        gameRecord.timeControl === timeControl &&
        gameRecord.playerRatingAfter !== null
    )
    .sort(
      (firstGame, secondGame) =>
        new Date(firstGame.playedAtIso).getTime() -
        new Date(secondGame.playedAtIso).getTime()
    );

  const gamesWithinSevenDays = matchingControlGames.filter(
    (gameRecord) =>
      new Date(gameRecord.playedAtIso).getTime() >= sevenDaysAgoMilliseconds
  );

  if (gamesWithinSevenDays.length === 0) {
    return 0;
  }

  const latestRating =
    gamesWithinSevenDays[gamesWithinSevenDays.length - 1].playerRatingAfter!;

  const gamesBeforeSevenDayWindow = matchingControlGames.filter(
    (gameRecord) =>
      new Date(gameRecord.playedAtIso).getTime() < sevenDaysAgoMilliseconds
  );

  if (gamesBeforeSevenDayWindow.length > 0) {
    const baselineRating =
      gamesBeforeSevenDayWindow[gamesBeforeSevenDayWindow.length - 1]
        .playerRatingAfter!;
    return latestRating - baselineRating;
  }

  const firstWindowGame = gamesWithinSevenDays[0];
  if (firstWindowGame.ratingDelta !== null && gamesWithinSevenDays.length === 1) {
    return firstWindowGame.ratingDelta;
  }

  return latestRating - firstWindowGame.playerRatingAfter!;
}

export function calculateCurrentWinStreak(
  normalizedGames: NormalizedPlayerGameRecord[],
  timeControl?: ChessTimeControl
): number {
  const relevantGames = normalizedGames
    .filter((gameRecord) =>
      timeControl ? gameRecord.timeControl === timeControl : true
    )
    .sort(
      (firstGame, secondGame) =>
        new Date(secondGame.playedAtIso).getTime() -
        new Date(firstGame.playedAtIso).getTime()
    );

  let consecutiveWinsCount = 0;

  for (const gameRecord of relevantGames) {
    if (gameRecord.gameResult === "win") {
      consecutiveWinsCount += 1;
    } else {
      break;
    }
  }

  return consecutiveWinsCount;
}

export function countGamesPlayedInLastThirtyDays(
  normalizedGames: NormalizedPlayerGameRecord[],
  timeControl: ChessTimeControl,
  referenceNowMilliseconds = Date.now()
): number {
  const thirtyDaysAgoMilliseconds =
    referenceNowMilliseconds - 30 * 24 * 60 * 60 * 1000;

  return normalizedGames.filter(
    (gameRecord) =>
      gameRecord.timeControl === timeControl &&
      new Date(gameRecord.playedAtIso).getTime() >= thirtyDaysAgoMilliseconds
  ).length;
}
