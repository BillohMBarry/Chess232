import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mockAuthFunction = vi.fn();
const mockIsSupabaseAdminConfigured = vi.fn();
const mockCreateAdminSupabaseServerClient = vi.fn();
const mockFetchChesscomPlayerProfile = vi.fn();
const mockSynchronizePlayerFromChesscom = vi.fn();
const mockRevalidateTag = vi.fn();
const mockRevalidatePath = vi.fn();

vi.mock("server-only", () => ({}));

vi.mock("@clerk/nextjs/server", () => ({
  auth: (...argumentsList: unknown[]) => mockAuthFunction(...argumentsList),
}));

vi.mock("next/cache", () => ({
  revalidateTag: (...argumentsList: unknown[]) =>
    mockRevalidateTag(...argumentsList),
  revalidatePath: (...argumentsList: unknown[]) =>
    mockRevalidatePath(...argumentsList),
}));

vi.mock("@/lib/config/environment", () => ({
  isSupabaseAdminConfigured: () => mockIsSupabaseAdminConfigured(),
  getAllowedApplicationOrigins: () => ["http://localhost:3000"],
}));

vi.mock("@/lib/supabase/adminServerClient", () => ({
  createAdminSupabaseServerClient: () => mockCreateAdminSupabaseServerClient(),
}));

vi.mock("@/lib/chesscom/chesscomApiClient", () => ({
  fetchChesscomPlayerProfile: (...argumentsList: unknown[]) =>
    mockFetchChesscomPlayerProfile(...argumentsList),
}));

vi.mock("@/lib/chesscom/syncPlayerService", () => ({
  synchronizePlayerFromChesscom: (...argumentsList: unknown[]) =>
    mockSynchronizePlayerFromChesscom(...argumentsList),
}));

function buildJsonPostRequest(urlPath: string, payload: unknown): NextRequest {
  return new NextRequest(`http://localhost:3000${urlPath}`, {
    method: "POST",
    headers: {
      origin: "http://localhost:3000",
      "content-type": "application/json",
    },
    body: JSON.stringify(payload),
  });
}

describe("POST /api/verification/start hardening", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    mockAuthFunction.mockResolvedValue({ userId: "clerk_user_1" });
    mockIsSupabaseAdminConfigured.mockReturnValue(true);
    mockFetchChesscomPlayerProfile.mockResolvedValue({
      status: 200,
      etag: '"etag-1"',
      data: {
        username: "SaloneMaster",
        url: "https://www.chess.com/member/salonemaster",
        avatar: null,
        title: null,
        status: "basic",
        joined: 1700000000,
        location: "Freetown",
      },
    });
  });

  it("returns 409 instead of 500 when another user has an active unexpired pending claim", async () => {
    const deletePlayerSpy = vi.fn();

    let playersSelectCallCount = 0;
    const supabaseMock = {
      from: vi.fn((tableName: string) => {
        if (tableName === "players") {
          return {
            select: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                maybeSingle: vi.fn().mockImplementation(async () => {
                  playersSelectCallCount += 1;
                  if (playersSelectCallCount === 1) {
                    return { data: null, error: null };
                  }
                  return {
                    data: {
                      id: 77,
                      clerk_user_id: "clerk_other_user",
                      account_status: "pending_verification",
                    },
                    error: null,
                  };
                }),
              }),
            }),
            delete: deletePlayerSpy,
          };
        }

        if (tableName === "verification_challenges") {
          return {
            select: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                eq: vi.fn().mockReturnValue({
                  eq: vi.fn().mockReturnValue({
                    gt: vi.fn().mockReturnValue({
                      order: vi.fn().mockReturnValue({
                        limit: vi.fn().mockReturnValue({
                          maybeSingle: vi.fn().mockResolvedValue({
                            data: {
                              id: 301,
                              expires_at: new Date(
                                Date.now() + 15 * 60 * 1000
                              ).toISOString(),
                            },
                            error: null,
                          }),
                        }),
                      }),
                    }),
                  }),
                }),
              }),
            }),
          };
        }

        throw new Error(`Unexpected table: ${tableName}`);
      }),
    };

    mockCreateAdminSupabaseServerClient.mockReturnValue(supabaseMock);

    const { POST: startVerificationHandler } = await import(
      "@/app/api/verification/start/route"
    );

    const response = await startVerificationHandler(
      buildJsonPostRequest("/api/verification/start", {
        fullName: "Mohamed Sesay",
        city: "Freetown",
        regionType: "sierra_leone",
        chesscomUsername: "salonemaster",
      })
    );

    expect(response.status).toBe(409);
    expect(deletePlayerSpy).not.toHaveBeenCalled();
    const payload = (await response.json()) as {
      success: boolean;
      error: string;
    };
    expect(payload.success).toBe(false);
    expect(payload.error).toContain("currently in progress");
  });

  it("returns 409 instead of 500 when the Chess.com username belongs to a suspended account", async () => {
    let playersSelectCallCount = 0;
    const supabaseMock = {
      from: vi.fn((tableName: string) => {
        if (tableName === "players") {
          return {
            select: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                maybeSingle: vi.fn().mockImplementation(async () => {
                  playersSelectCallCount += 1;
                  if (playersSelectCallCount === 1) {
                    return { data: null, error: null };
                  }
                  return {
                    data: {
                      id: 88,
                      clerk_user_id: "clerk_suspended_user",
                      account_status: "suspended",
                    },
                    error: null,
                  };
                }),
              }),
            }),
          };
        }
        throw new Error(`Unexpected table: ${tableName}`);
      }),
    };

    mockCreateAdminSupabaseServerClient.mockReturnValue(supabaseMock);

    const { POST: startVerificationHandler } = await import(
      "@/app/api/verification/start/route"
    );

    const response = await startVerificationHandler(
      buildJsonPostRequest("/api/verification/start", {
        fullName: "Mohamed Sesay",
        city: "Freetown",
        regionType: "sierra_leone",
        chesscomUsername: "salonemaster",
      })
    );

    expect(response.status).toBe(409);
  });

  it("returns 503 instead of 500 when Chess.com profile lookup times out", async () => {
    mockFetchChesscomPlayerProfile.mockResolvedValue({
      status: 504,
      etag: null,
      data: null,
      networkError: true,
    });

    const supabaseMock = {
      from: vi.fn((tableName: string) => {
        if (tableName === "players") {
          return {
            select: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                maybeSingle: vi
                  .fn()
                  .mockResolvedValue({ data: null, error: null }),
              }),
            }),
          };
        }
        throw new Error(`Unexpected table: ${tableName}`);
      }),
    };

    mockCreateAdminSupabaseServerClient.mockReturnValue(supabaseMock);

    const { POST: startVerificationHandler } = await import(
      "@/app/api/verification/start/route"
    );

    const response = await startVerificationHandler(
      buildJsonPostRequest("/api/verification/start", {
        fullName: "Mohamed Sesay",
        city: "Freetown",
        regionType: "sierra_leone",
        chesscomUsername: "salonemaster",
      })
    );

    expect(response.status).toBe(503);
  });

  it("reuses an active unexpired challenge for the same username unless regenerateCode is true", async () => {
    const insertChallengeSpy = vi.fn();
    const existingExpiresAt = new Date(
      Date.now() + 25 * 60 * 1000
    ).toISOString();
    const existingCreatedAt = new Date(
      Date.now() - 5 * 60 * 1000
    ).toISOString();

    const supabaseMock = {
      from: vi.fn((tableName: string) => {
        if (tableName === "players") {
          return {
            select: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                maybeSingle: vi
                  .fn()
                  .mockResolvedValue({ data: null, error: null }),
              }),
            }),
            upsert: vi.fn().mockResolvedValue({ error: null }),
          };
        }

        if (tableName === "verification_challenges") {
          return {
            select: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                eq: vi.fn().mockReturnValue({
                  gt: vi.fn().mockReturnValue({
                    order: vi.fn().mockReturnValue({
                      limit: vi.fn().mockReturnValue({
                        maybeSingle: vi.fn().mockResolvedValue({
                          data: {
                            id: 505,
                            chesscom_username: "salonemaster",
                            verification_code: "CHESS232-KEEP99",
                            created_at: existingCreatedAt,
                            expires_at: existingExpiresAt,
                            attempt_count: 1,
                            last_attempt_at: null,
                            last_observed_location: "Bo",
                          },
                          error: null,
                        }),
                      }),
                    }),
                  }),
                }),
              }),
            }),
            insert: insertChallengeSpy,
          };
        }

        throw new Error(`Unexpected table: ${tableName}`);
      }),
    };

    mockCreateAdminSupabaseServerClient.mockReturnValue(supabaseMock);

    const { POST: startVerificationHandler } = await import(
      "@/app/api/verification/start/route"
    );

    const response = await startVerificationHandler(
      buildJsonPostRequest("/api/verification/start", {
        fullName: "Mohamed Sesay",
        city: "Bo",
        regionType: "sierra_leone",
        chesscomUsername: "salonemaster",
      })
    );

    expect(response.status).toBe(200);
    expect(insertChallengeSpy).not.toHaveBeenCalled();

    const payload = (await response.json()) as {
      success: boolean;
      reusedExistingChallenge: boolean;
      verificationCode: string;
      attemptCount: number;
      lastObservedLocation: string | null;
      serverNow: string;
    };

    expect(payload.success).toBe(true);
    expect(payload.reusedExistingChallenge).toBe(true);
    expect(payload.verificationCode).toBe("CHESS232-KEEP99");
    expect(payload.attemptCount).toBe(1);
    expect(payload.lastObservedLocation).toBe("Bo");
    expect(payload.serverNow).toMatch(/^\d{4}-\d{2}-\d{2}T/);
  });

  it("enforces the 30-second cooldown when regenerating an active unexpired challenge", async () => {
    const justCreatedAt = new Date(Date.now() - 5 * 1000).toISOString();
    const activeExpiresAt = new Date(
      Date.now() + 29 * 60 * 1000
    ).toISOString();

    const supabaseMock = {
      from: vi.fn((tableName: string) => {
        if (tableName === "players") {
          return {
            select: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                maybeSingle: vi
                  .fn()
                  .mockResolvedValue({ data: null, error: null }),
              }),
            }),
            upsert: vi.fn().mockResolvedValue({ error: null }),
          };
        }

        if (tableName === "verification_challenges") {
          return {
            select: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                eq: vi.fn().mockReturnValue({
                  gt: vi.fn().mockReturnValue({
                    order: vi.fn().mockReturnValue({
                      limit: vi.fn().mockReturnValue({
                        maybeSingle: vi.fn().mockResolvedValue({
                          data: {
                            id: 506,
                            chesscom_username: "salonemaster",
                            verification_code: "CHESS232-WAIT30",
                            created_at: justCreatedAt,
                            expires_at: activeExpiresAt,
                            attempt_count: 0,
                            last_attempt_at: null,
                            last_observed_location: null,
                          },
                          error: null,
                        }),
                      }),
                    }),
                  }),
                }),
              }),
            }),
          };
        }

        throw new Error(`Unexpected table: ${tableName}`);
      }),
    };

    mockCreateAdminSupabaseServerClient.mockReturnValue(supabaseMock);

    const { POST: startVerificationHandler } = await import(
      "@/app/api/verification/start/route"
    );

    const response = await startVerificationHandler(
      buildJsonPostRequest("/api/verification/start", {
        fullName: "Mohamed Sesay",
        city: "Bo",
        regionType: "sierra_leone",
        chesscomUsername: "salonemaster",
        regenerateCode: true,
      })
    );

    expect(response.status).toBe(429);
    expect(Number(response.headers.get("Retry-After"))).toBeGreaterThan(0);
  });
});

describe("POST /api/verification/verify state machine and hardening", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    mockAuthFunction.mockResolvedValue({ userId: "clerk_user_1" });
    mockIsSupabaseAdminConfigured.mockReturnValue(true);
  });

  it("returns 200 OK pending_propagation (not 409) and records attempt metadata when code is not yet visible", async () => {
    const updatePayloadSpy = vi.fn().mockReturnValue({
      eq: vi.fn().mockResolvedValue({ error: null }),
    });

    mockFetchChesscomPlayerProfile.mockResolvedValue({
      status: 200,
      etag: '"etag-2"',
      data: {
        username: "SaloneMaster",
        url: "https://www.chess.com/member/salonemaster",
        location: "Freetown",
      },
    });

    const supabaseMock = {
      from: vi.fn((tableName: string) => {
        if (tableName === "verification_challenges") {
          return {
            select: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                eq: vi.fn().mockReturnValue({
                  maybeSingle: vi.fn().mockResolvedValue({
                    data: {
                      id: 901,
                      chesscom_username: "salonemaster",
                      verification_code: "CHESS232-XYZ789",
                      challenge_status: "pending",
                      expires_at: new Date(
                        Date.now() + 20 * 60 * 1000
                      ).toISOString(),
                      attempt_count: 1,
                      last_attempt_at: new Date(
                        Date.now() - 45 * 1000
                      ).toISOString(),
                      last_observed_location: null,
                    },
                    error: null,
                  }),
                }),
              }),
            }),
            update: updatePayloadSpy,
          };
        }
        throw new Error(`Unexpected table: ${tableName}`);
      }),
    };

    mockCreateAdminSupabaseServerClient.mockReturnValue(supabaseMock);

    const { POST: verifyChallengeHandler } = await import(
      "@/app/api/verification/verify/route"
    );

    const response = await verifyChallengeHandler(
      buildJsonPostRequest("/api/verification/verify", { challengeId: 901 })
    );

    expect(response.status).toBe(200);
    const payload = (await response.json()) as {
      success: boolean;
      verified: boolean;
      verificationState: string;
      attemptCount: number;
      retryAfterSeconds: number;
      currentObservedLocation: string | null;
      nextVerifyAvailableAt: string;
    };

    expect(payload.success).toBe(false);
    expect(payload.verified).toBe(false);
    expect(payload.verificationState).toBe("pending_propagation");
    expect(payload.attemptCount).toBe(2);
    expect(payload.retryAfterSeconds).toBe(20);
    expect(payload.currentObservedLocation).toBe("Freetown");
    expect(payload.nextVerifyAvailableAt).toMatch(/^\d{4}-\d{2}-\d{2}T/);
    expect(updatePayloadSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        attempt_count: 2,
        last_observed_location: "Freetown",
      })
    );
  });

  it("enforces server-side 20-second cooldown with 429 and Retry-After without hitting Chess.com", async () => {
    const supabaseMock = {
      from: vi.fn((tableName: string) => {
        if (tableName === "verification_challenges") {
          return {
            select: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                eq: vi.fn().mockReturnValue({
                  maybeSingle: vi.fn().mockResolvedValue({
                    data: {
                      id: 902,
                      chesscom_username: "salonemaster",
                      verification_code: "CHESS232-XYZ789",
                      challenge_status: "pending",
                      expires_at: new Date(
                        Date.now() + 20 * 60 * 1000
                      ).toISOString(),
                      attempt_count: 2,
                      last_attempt_at: new Date(
                        Date.now() - 5 * 1000
                      ).toISOString(),
                      last_observed_location: "Freetown",
                    },
                    error: null,
                  }),
                }),
              }),
            }),
          };
        }
        throw new Error(`Unexpected table: ${tableName}`);
      }),
    };

    mockCreateAdminSupabaseServerClient.mockReturnValue(supabaseMock);

    const { POST: verifyChallengeHandler } = await import(
      "@/app/api/verification/verify/route"
    );

    const response = await verifyChallengeHandler(
      buildJsonPostRequest("/api/verification/verify", { challengeId: 902 })
    );

    expect(response.status).toBe(429);
    expect(Number(response.headers.get("Retry-After"))).toBeGreaterThan(0);
    expect(mockFetchChesscomPlayerProfile).not.toHaveBeenCalled();

    const payload = (await response.json()) as {
      verificationState: string;
      currentObservedLocation: string | null;
    };
    expect(payload.verificationState).toBe("cooldown_active");
    expect(payload.currentObservedLocation).toBe("Freetown");
  });

  it("returns 429 attempts_exhausted once 20 checks are used on a challenge", async () => {
    const supabaseMock = {
      from: vi.fn((tableName: string) => {
        if (tableName === "verification_challenges") {
          return {
            select: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                eq: vi.fn().mockReturnValue({
                  maybeSingle: vi.fn().mockResolvedValue({
                    data: {
                      id: 903,
                      chesscom_username: "salonemaster",
                      verification_code: "CHESS232-XYZ789",
                      challenge_status: "pending",
                      expires_at: new Date(
                        Date.now() + 10 * 60 * 1000
                      ).toISOString(),
                      attempt_count: 20,
                      last_attempt_at: new Date(
                        Date.now() - 60 * 1000
                      ).toISOString(),
                      last_observed_location: "Freetown",
                    },
                    error: null,
                  }),
                }),
              }),
            }),
          };
        }
        throw new Error(`Unexpected table: ${tableName}`);
      }),
    };

    mockCreateAdminSupabaseServerClient.mockReturnValue(supabaseMock);

    const { POST: verifyChallengeHandler } = await import(
      "@/app/api/verification/verify/route"
    );

    const response = await verifyChallengeHandler(
      buildJsonPostRequest("/api/verification/verify", { challengeId: 903 })
    );

    expect(response.status).toBe(429);
    const payload = (await response.json()) as { verificationState: string };
    expect(payload.verificationState).toBe("attempts_exhausted");
  });

  it("still succeeds with 200 verified if post-verification archive sync throws", async () => {
    const errorLogSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    mockFetchChesscomPlayerProfile.mockResolvedValue({
      status: 200,
      etag: '"etag-3"',
      data: {
        username: "SaloneMaster",
        url: "https://www.chess.com/member/salonemaster",
        location: "Freetown CHESS232-WIN232",
        avatar: null,
        title: null,
      },
    });
    mockSynchronizePlayerFromChesscom.mockRejectedValue(
      new Error("Chess.com archive gateway timeout")
    );

    const supabaseMock = {
      from: vi.fn((tableName: string) => {
        if (tableName === "verification_challenges") {
          return {
            select: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                eq: vi.fn().mockReturnValue({
                  maybeSingle: vi.fn().mockResolvedValue({
                    data: {
                      id: 904,
                      chesscom_username: "salonemaster",
                      verification_code: "CHESS232-WIN232",
                      challenge_status: "pending",
                      expires_at: new Date(
                        Date.now() + 15 * 60 * 1000
                      ).toISOString(),
                      attempt_count: 0,
                      last_attempt_at: null,
                      last_observed_location: null,
                    },
                    error: null,
                  }),
                }),
              }),
            }),
            update: vi.fn().mockReturnValue({
              eq: vi.fn().mockResolvedValue({ error: null }),
            }),
          };
        }

        if (tableName === "players") {
          return {
            update: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                eq: vi.fn().mockReturnValue({
                  select: vi.fn().mockReturnValue({
                    single: vi.fn().mockResolvedValue({
                      data: { id: 12, chesscom_username: "salonemaster" },
                      error: null,
                    }),
                  }),
                }),
              }),
            }),
          };
        }

        throw new Error(`Unexpected table: ${tableName}`);
      }),
    };

    mockCreateAdminSupabaseServerClient.mockReturnValue(supabaseMock);

    const { POST: verifyChallengeHandler } = await import(
      "@/app/api/verification/verify/route"
    );

    const response = await verifyChallengeHandler(
      buildJsonPostRequest("/api/verification/verify", { challengeId: 904 })
    );

    expect(response.status).toBe(200);
    const payload = (await response.json()) as {
      success: boolean;
      verified: boolean;
      verificationState: string;
      initialSyncCompleted: boolean;
      redirectUrl: string;
    };

    expect(payload.success).toBe(true);
    expect(payload.verified).toBe(true);
    expect(payload.verificationState).toBe("verified");
    expect(payload.initialSyncCompleted).toBe(false);
    expect(payload.redirectUrl).toBe("/players/salonemaster");
    expect(mockRevalidatePath).toHaveBeenCalledWith("/players/salonemaster");

    errorLogSpy.mockRestore();
  });
});
