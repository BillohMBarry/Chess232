import "server-only";

import { getChesscomUserAgentHeader } from "@/lib/config/environment";
import type {
  ChesscomArchivesIndexResponse,
  ChesscomMonthlyGamesResponse,
  ChesscomPlayerStatsResponse,
  ChesscomPublicPlayerProfile,
  ChesscomRawArchiveGame,
} from "@/lib/chesscom/chesscomTypes";

const CHESSCOM_PUBLIC_API_BASE_URL = "https://api.chess.com/pub";
const SERIAL_REQUEST_SPACING_MILLISECONDS = 250;
const CHESSCOM_REQUEST_TIMEOUT_MILLISECONDS = 10_000;

export interface ChesscomFetchResult<PayloadType> {
  status: number;
  etag: string | null;
  data: PayloadType | null;
  networkError?: boolean;
}

function waitMilliseconds(durationMilliseconds: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, durationMilliseconds));
}

function isTimeoutError(caughtError: unknown): boolean {
  if (!(caughtError instanceof Error)) {
    return false;
  }

  return (
    caughtError.name === "TimeoutError" || caughtError.name === "AbortError"
  );
}

async function fetchChesscomEndpoint<PayloadType>(
  endpointUrl: string,
  options?: {
    previousEtag?: string | null;
    bypassCache?: boolean;
  }
): Promise<ChesscomFetchResult<PayloadType>> {
  const maxAttempts = 3;
  let lastNetworkErrorWasTimeout = false;

  for (
    let attemptNumber = 1;
    attemptNumber <= maxAttempts;
    attemptNumber += 1
  ) {
    const requestHeaders: Record<string, string> = {
      "User-Agent": getChesscomUserAgentHeader(),
      Accept: "application/json",
    };

    if (options?.previousEtag && !options.bypassCache) {
      requestHeaders["If-None-Match"] = options.previousEtag;
    }

    if (options?.bypassCache) {
      requestHeaders["Cache-Control"] = "no-cache";
    }

    let response: Response;
    try {
      response = await fetch(endpointUrl, {
        method: "GET",
        headers: requestHeaders,
        cache: "no-store",
        signal: AbortSignal.timeout(CHESSCOM_REQUEST_TIMEOUT_MILLISECONDS),
      });
    } catch (fetchError) {
      lastNetworkErrorWasTimeout = isTimeoutError(fetchError);
      if (attemptNumber < maxAttempts) {
        await waitMilliseconds(750 * attemptNumber);
        continue;
      }

      return {
        status: lastNetworkErrorWasTimeout ? 504 : 503,
        etag: null,
        data: null,
        networkError: true,
      };
    }

    if (response.status === 304) {
      return {
        status: 304,
        etag: response.headers.get("etag") ?? options?.previousEtag ?? null,
        data: null,
      };
    }

    if (response.status === 429 && attemptNumber < maxAttempts) {
      await waitMilliseconds(1000 * attemptNumber * 2);
      continue;
    }

    if (response.status >= 500 && attemptNumber < maxAttempts) {
      await waitMilliseconds(750 * attemptNumber);
      continue;
    }

    if (!response.ok) {
      return {
        status: response.status,
        etag: null,
        data: null,
      };
    }

    try {
      const parsedJsonBody = (await response.json()) as PayloadType;
      return {
        status: response.status,
        etag: response.headers.get("etag"),
        data: parsedJsonBody,
      };
    } catch {
      if (attemptNumber < maxAttempts) {
        await waitMilliseconds(750 * attemptNumber);
        continue;
      }

      return {
        status: 502,
        etag: null,
        data: null,
        networkError: true,
      };
    }
  }

  return {
    status: lastNetworkErrorWasTimeout ? 504 : 429,
    etag: null,
    data: null,
    networkError: lastNetworkErrorWasTimeout || undefined,
  };
}

export async function fetchChesscomPlayerProfile(
  chesscomUsername: string,
  options?: {
    previousEtag?: string | null;
    bypassCache?: boolean;
  }
): Promise<ChesscomFetchResult<ChesscomPublicPlayerProfile>> {
  const encodedUsername = encodeURIComponent(chesscomUsername.toLowerCase());
  return fetchChesscomEndpoint<ChesscomPublicPlayerProfile>(
    `${CHESSCOM_PUBLIC_API_BASE_URL}/player/${encodedUsername}`,
    options
  );
}

export async function fetchChesscomPlayerStats(
  chesscomUsername: string,
  previousEtag?: string | null
): Promise<ChesscomFetchResult<ChesscomPlayerStatsResponse>> {
  const encodedUsername = encodeURIComponent(chesscomUsername.toLowerCase());
  return fetchChesscomEndpoint<ChesscomPlayerStatsResponse>(
    `${CHESSCOM_PUBLIC_API_BASE_URL}/player/${encodedUsername}/stats`,
    { previousEtag }
  );
}

export async function fetchRecentMonthlyGameArchives(
  chesscomUsername: string,
  maxMonthsToImport = 6
): Promise<ChesscomRawArchiveGame[]> {
  const encodedUsername = encodeURIComponent(chesscomUsername.toLowerCase());
  const archivesIndexResult =
    await fetchChesscomEndpoint<ChesscomArchivesIndexResponse>(
      `${CHESSCOM_PUBLIC_API_BASE_URL}/player/${encodedUsername}/games/archives`
    );

  if (
    archivesIndexResult.status !== 200 ||
    !archivesIndexResult.data?.archives ||
    archivesIndexResult.data.archives.length === 0
  ) {
    return [];
  }

  const safeMonthCount = Math.max(1, Math.min(maxMonthsToImport, 6));
  const recentArchiveUrls = archivesIndexResult.data.archives.slice(
    -safeMonthCount
  );

  const collectedGames: ChesscomRawArchiveGame[] = [];

  for (const archiveUrl of recentArchiveUrls) {
    // Only fetch strictly verified Chess.com archive URLs
    if (!archiveUrl.startsWith(`${CHESSCOM_PUBLIC_API_BASE_URL}/player/`)) {
      continue;
    }

    await waitMilliseconds(SERIAL_REQUEST_SPACING_MILLISECONDS);
    const monthlyGamesResult =
      await fetchChesscomEndpoint<ChesscomMonthlyGamesResponse>(archiveUrl);

    if (
      monthlyGamesResult.status === 200 &&
      Array.isArray(monthlyGamesResult.data?.games)
    ) {
      collectedGames.push(...monthlyGamesResult.data.games);
    }
  }

  return collectedGames;
}
