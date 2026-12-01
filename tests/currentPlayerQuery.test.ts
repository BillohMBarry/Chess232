import { beforeEach, describe, expect, it, vi } from "vitest";

const mockAuthFunction = vi.fn();
const mockIoFunction = vi.fn();
const mockIsClerkServerConfigured = vi.fn();
const mockIsSupabaseAdminConfigured = vi.fn();
const mockCreateAdminSupabaseServerClient = vi.fn();

vi.mock("server-only", () => ({}));

vi.mock("@clerk/nextjs/server", () => ({
  auth: (...argumentsList: unknown[]) => mockAuthFunction(...argumentsList),
}));

vi.mock("next/cache", () => ({
  io: (...argumentsList: unknown[]) => mockIoFunction(...argumentsList),
}));

vi.mock("@/lib/config/environment", () => ({
  isClerkServerConfigured: () => mockIsClerkServerConfigured(),
  isSupabaseAdminConfigured: () => mockIsSupabaseAdminConfigured(),
}));

vi.mock("@/lib/supabase/adminServerClient", () => ({
  createAdminSupabaseServerClient: () => mockCreateAdminSupabaseServerClient(),
}));

function createMockSupabaseQueryClient(options?: {
  simulateMissingTrackingColumns?: boolean;
}) {
  const playerMaybeSingleMock = vi.fn().mockResolvedValue({
    data: {
      id: 42,
      clerk_user_id: "user_test_123",
      chesscom_username: "saloneknight",
      chesscom_display_username: "SaloneKnight",
      full_name: "Mohamed Kamara",
      city: "Freetown",
      region_type: "sierra_leone",
      avatar_url: null,
      chesscom_profile_url: "https://www.chess.com/member/saloneknight",
      chesscom_title: null,
      account_status: "verified",
      verification_method: "location_code",
      verified_at: "2026-11-29T12:00:00.000Z",
      chesscom_joined_at: "2020-01-01T00:00:00.000Z",
      last_synced_at: "2026-11-30T10:00:00.000Z",
      last_manual_sync_at: null,
      created_at: "2026-11-29T12:00:00.000Z",
    },
  });

  const challengeMaybeSingleMock = vi.fn();
  if (options?.simulateMissingTrackingColumns) {
    challengeMaybeSingleMock
      .mockResolvedValueOnce({
        data: null,
        error: { code: "42703", message: "column attempt_count does not exist" },
      })
      .mockResolvedValueOnce({
        data: {
          id: 99,
          chesscom_username: "saloneknight",
          verification_code: "CHESS232-ABC123",
          created_at: "2026-11-30T23:45:00.000Z",
          expires_at: "2026-12-01T00:15:00.000Z",
        },
        error: null,
      });
  } else {
    challengeMaybeSingleMock.mockResolvedValue({
      data: {
        id: 99,
        chesscom_username: "saloneknight",
        verification_code: "CHESS232-ABC123",
        created_at: "2026-11-30T23:45:00.000Z",
        expires_at: "2026-12-01T00:15:00.000Z",
        attempt_count: 2,
        last_attempt_at: null,
        last_observed_location: "Freetown",
      },
      error: null,
    });
  }

  const challengeGtFilterMock = vi.fn().mockReturnValue({
    order: vi.fn().mockReturnValue({
      limit: vi.fn().mockReturnValue({
        maybeSingle: challengeMaybeSingleMock,
      }),
    }),
  });

  const supabaseClientMock = {
    from: vi.fn((tableName: string) => {
      if (tableName === "players") {
        return {
          select: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnValue({
              maybeSingle: playerMaybeSingleMock,
            }),
          }),
        };
      }

      if (tableName === "verification_challenges") {
        return {
          select: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                gt: challengeGtFilterMock,
              }),
            }),
          }),
        };
      }

      throw new Error(`Unexpected table queried: ${tableName}`);
    }),
  };

  return {
    supabaseClientMock,
    challengeGtFilterMock,
  };
}

describe("getAuthenticatedPlayerContext dynamic IO boundary", () => {
  beforeEach(() => {
    mockAuthFunction.mockReset();
    mockIoFunction.mockReset();
    mockIsClerkServerConfigured.mockReset();
    mockIsSupabaseAdminConfigured.mockReset();
    mockCreateAdminSupabaseServerClient.mockReset();
  });

  it("suspends on next/cache io() before reading current time or querying Supabase", async () => {
    mockIsClerkServerConfigured.mockReturnValue(true);
    mockIsSupabaseAdminConfigured.mockReturnValue(true);
    mockAuthFunction.mockResolvedValue({ userId: "user_test_123" });

    let resolveDynamicIoBoundary: (() => void) | undefined;
    const pendingDynamicIoPromise = new Promise<void>((resolvePromise) => {
      resolveDynamicIoBoundary = resolvePromise;
    });
    mockIoFunction.mockReturnValue(pendingDynamicIoPromise);

    const { supabaseClientMock, challengeGtFilterMock } =
      createMockSupabaseQueryClient();
    mockCreateAdminSupabaseServerClient.mockReturnValue(supabaseClientMock);

    const { getAuthenticatedPlayerContext } = await import(
      "@/lib/data/currentPlayerQuery"
    );

    const pendingContextPromise = getAuthenticatedPlayerContext();

    // Flush microtasks up to the io() boundary without resolving it.
    await Promise.resolve();
    await Promise.resolve();

    expect(mockIoFunction).toHaveBeenCalledTimes(1);
    expect(mockCreateAdminSupabaseServerClient).not.toHaveBeenCalled();
    expect(challengeGtFilterMock).not.toHaveBeenCalled();

    resolveDynamicIoBoundary?.();
    const resolvedPlayerContext = await pendingContextPromise;

    expect(mockCreateAdminSupabaseServerClient).toHaveBeenCalledTimes(1);
    expect(challengeGtFilterMock).toHaveBeenCalledWith(
      "expires_at",
      expect.stringMatching(/^\d{4}-\d{2}-\d{2}T/)
    );
    expect(resolvedPlayerContext.clerkUserId).toBe("user_test_123");
    expect(resolvedPlayerContext.serverNowIso).toMatch(/^\d{4}-\d{2}-\d{2}T/);
    expect(resolvedPlayerContext.player?.chesscomUsername).toBe("saloneknight");
    expect(resolvedPlayerContext.activeChallenge?.verificationCode).toBe(
      "CHESS232-ABC123"
    );
    expect(resolvedPlayerContext.activeChallenge?.attemptCount).toBe(2);
    expect(resolvedPlayerContext.activeChallenge?.lastObservedLocation).toBe(
      "Freetown"
    );
  });

  it("falls back cleanly when attempt tracking columns have not been migrated yet", async () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    mockIsClerkServerConfigured.mockReturnValue(true);
    mockIsSupabaseAdminConfigured.mockReturnValue(true);
    mockAuthFunction.mockResolvedValue({ userId: "user_test_123" });
    mockIoFunction.mockResolvedValue(undefined);

    const { supabaseClientMock } = createMockSupabaseQueryClient({
      simulateMissingTrackingColumns: true,
    });
    mockCreateAdminSupabaseServerClient.mockReturnValue(supabaseClientMock);

    const { getAuthenticatedPlayerContext } = await import(
      "@/lib/data/currentPlayerQuery"
    );

    const resolvedPlayerContext = await getAuthenticatedPlayerContext();

    expect(resolvedPlayerContext.activeChallenge?.verificationCode).toBe(
      "CHESS232-ABC123"
    );
    expect(resolvedPlayerContext.activeChallenge?.attemptCount).toBe(0);
    expect(resolvedPlayerContext.activeChallenge?.lastObservedLocation).toBeNull();
    warnSpy.mockRestore();
  });

  it("returns signed-out context without calling io() when Clerk has no active user", async () => {
    mockIsClerkServerConfigured.mockReturnValue(true);
    mockIsSupabaseAdminConfigured.mockReturnValue(true);
    mockAuthFunction.mockResolvedValue({ userId: null });

    const { getAuthenticatedPlayerContext } = await import(
      "@/lib/data/currentPlayerQuery"
    );

    const resolvedPlayerContext = await getAuthenticatedPlayerContext();

    expect(resolvedPlayerContext).toEqual({
      clerkUserId: null,
      serverNowIso: null,
      player: null,
      activeChallenge: null,
    });
    expect(mockIoFunction).not.toHaveBeenCalled();
    expect(mockCreateAdminSupabaseServerClient).not.toHaveBeenCalled();
  });
});
