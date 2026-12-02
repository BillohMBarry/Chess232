import { beforeEach, describe, expect, it, vi } from "vitest";

const mockCacheLife = vi.fn();
const mockCacheTag = vi.fn();
const mockCreatePublicSupabaseServerClient = vi.fn();

vi.mock("server-only", () => ({}));

vi.mock("next/cache", () => ({
  cacheLife: (...argumentsList: unknown[]) => mockCacheLife(...argumentsList),
  cacheTag: (...argumentsList: unknown[]) => mockCacheTag(...argumentsList),
}));

vi.mock("@/lib/supabase/publicServerClient", () => ({
  createPublicSupabaseServerClient: () =>
    mockCreatePublicSupabaseServerClient(),
}));

describe("createTimeoutAwareSupabaseFetch", () => {
  it("aborts stalled requests once the configured timeout elapses", async () => {
    const { createTimeoutAwareSupabaseFetch } = await import(
      "@/lib/supabase/fetchWithTimeout"
    );

    const stalledFetchMock = vi.fn(
      (_requestInput: Parameters<typeof fetch>[0], requestInit?: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          const requestSignal = requestInit?.signal;
          if (!requestSignal) {
            reject(new Error("Expected an abort signal"));
            return;
          }
          requestSignal.addEventListener(
            "abort",
            () => {
              reject(requestSignal.reason);
            },
            { once: true }
          );
        })
    );

    const timeoutAwareFetch = createTimeoutAwareSupabaseFetch(
      25,
      stalledFetchMock as unknown as typeof fetch
    );

    await expect(
      timeoutAwareFetch("https://example.supabase.co/rest/v1/players")
    ).rejects.toThrow();
    expect(stalledFetchMock).toHaveBeenCalledTimes(1);
  });

  it("propagates caller-initiated aborts alongside the timeout signal", async () => {
    const { createTimeoutAwareSupabaseFetch } = await import(
      "@/lib/supabase/fetchWithTimeout"
    );

    const callerAbortController = new AbortController();
    let observedAbortSignal: AbortSignal | null | undefined;

    const mockFetchFunction = vi.fn(
      (_requestInput: Parameters<typeof fetch>[0], requestInit?: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          observedAbortSignal = requestInit?.signal;
          observedAbortSignal?.addEventListener(
            "abort",
            () => reject(new Error("Caller aborted request")),
            { once: true }
          );
        })
    );

    const timeoutAwareFetch = createTimeoutAwareSupabaseFetch(
      5_000,
      mockFetchFunction as unknown as typeof fetch
    );

    const pendingResponse = timeoutAwareFetch(
      "https://example.supabase.co/rest/v1/players",
      { signal: callerAbortController.signal }
    );

    callerAbortController.abort();

    await expect(pendingResponse).rejects.toThrow("Caller aborted request");
    expect(observedAbortSignal?.aborted).toBe(true);
  });
});

function createMockCommunitySupabaseClient(options: {
  simulateTimeoutError?: boolean;
}) {
  const timeoutErrorObject = {
    message: "TimeoutError: The operation was aborted due to timeout",
  };

  const leaderboardQueryCount = { current: 0 };

  return {
    from: vi.fn((tableName: string) => {
      if (tableName === "players") {
        return {
          select: vi.fn().mockReturnValue({
            eq: vi.fn().mockResolvedValue(
              options.simulateTimeoutError
                ? { count: null, error: timeoutErrorObject }
                : { count: 14, error: null }
            ),
          }),
        };
      }

      if (tableName === "national_leaderboard_view") {
        leaderboardQueryCount.current += 1;
        if (leaderboardQueryCount.current === 1) {
          return {
            select: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                order: vi.fn().mockReturnValue({
                  limit: vi.fn().mockReturnValue({
                    maybeSingle: vi.fn().mockResolvedValue(
                      options.simulateTimeoutError
                        ? { data: null, error: timeoutErrorObject }
                        : {
                            data: {
                              current_rating: 2148,
                              chesscom_display_username: "AnsuSL_232",
                            },
                            error: null,
                          }
                    ),
                  }),
                }),
              }),
            }),
          };
        }

        return {
          select: vi.fn().mockResolvedValue(
            options.simulateTimeoutError
              ? { data: null, error: timeoutErrorObject }
              : {
                  data: [
                    {
                      player_id: 1,
                      total_games_count: 120,
                      games_last_30_days: 12,
                    },
                    {
                      player_id: 2,
                      total_games_count: 80,
                      games_last_30_days: 0,
                    },
                  ],
                  error: null,
                }
          ),
        };
      }

      if (tableName === "sync_logs") {
        return {
          select: vi.fn().mockReturnValue({
            in: vi.fn().mockReturnValue({
              order: vi.fn().mockReturnValue({
                limit: vi.fn().mockReturnValue({
                  maybeSingle: vi.fn().mockResolvedValue(
                    options.simulateTimeoutError
                      ? { data: null, error: timeoutErrorObject }
                      : {
                          data: { completed_at: "2026-12-01T10:00:00.000Z" },
                          error: null,
                        }
                  ),
                }),
              }),
            }),
          }),
        };
      }

      throw new Error(`Unexpected table queried: ${tableName}`);
    }),
  };
}

describe("communityStatsQueries degraded error handling", () => {
  beforeEach(() => {
    mockCacheLife.mockReset();
    mockCacheTag.mockReset();
    mockCreatePublicSupabaseServerClient.mockReset();
  });

  it("applies the minutes cacheLife profile when Supabase queries succeed", async () => {
    mockCreatePublicSupabaseServerClient.mockReturnValue(
      createMockCommunitySupabaseClient({ simulateTimeoutError: false })
    );

    const { getCommunityStatistics } = await import(
      "@/lib/data/communityStatsQueries"
    );
    const statisticsSummary = await getCommunityStatistics();

    expect(statisticsSummary).toEqual({
      registeredPlayersCount: 14,
      highestRapidRating: 2148,
      highestRapidHolderUsername: "AnsuSL_232",
      totalGamesTrackedCount: 200,
      activePlayersThirtyDaysCount: 1,
      lastSyncedAt: "2026-12-01T10:00:00.000Z",
      isSampleData: false,
    });
    expect(mockCacheLife).toHaveBeenCalledTimes(1);
    expect(mockCacheLife).toHaveBeenCalledWith("minutes");
  });

  it("logs a warning and uses a short prerender-safe cacheLife when Supabase times out", async () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    mockCreatePublicSupabaseServerClient.mockReturnValue(
      createMockCommunitySupabaseClient({ simulateTimeoutError: true })
    );

    const { getCommunityStatistics } = await import(
      "@/lib/data/communityStatsQueries"
    );
    const statisticsSummary = await getCommunityStatistics();

    expect(statisticsSummary.registeredPlayersCount).toBe(0);
    expect(statisticsSummary.highestRapidRating).toBeNull();
    expect(mockCacheLife).toHaveBeenCalledTimes(1);
    expect(mockCacheLife).toHaveBeenCalledWith({
      stale: 30,
      revalidate: 10,
      expire: 300,
    });
    expect(warnSpy).toHaveBeenCalledTimes(1);
    warnSpy.mockRestore();
  });
});
