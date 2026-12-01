import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mockAuthFunction = vi.fn();
const mockAuthProtectFunction = vi.fn();

vi.mock("server-only", () => ({}));

vi.mock("@clerk/nextjs/server", () => {
  const mockedAuth = Object.assign(
    (...argumentsList: unknown[]) => mockAuthFunction(...argumentsList),
    {
      protect: (...argumentsList: unknown[]) =>
        mockAuthProtectFunction(...argumentsList),
    }
  );

  return {
    auth: mockedAuth,
    clerkMiddleware: vi.fn(() => vi.fn()),
  };
});

describe("Resource-based Clerk authentication protection", () => {
  beforeEach(() => {
    mockAuthFunction.mockReset();
    mockAuthProtectFunction.mockReset();
  });

  it("removes deprecated createRouteMatcher from proxy.ts while keeping clerkMiddleware", () => {
    const proxyFilePath = path.resolve(process.cwd(), "proxy.ts");
    const proxySourceContent = readFileSync(proxyFilePath, "utf8");

    expect(proxySourceContent).not.toContain("createRouteMatcher");
    expect(proxySourceContent).toContain("clerkMiddleware()");
    expect(proxySourceContent).toContain("export const config");
  });

  it("provides a loading.tsx Suspense boundary next to app/account/page.tsx", () => {
    const accountLoadingPath = path.resolve(
      process.cwd(),
      "app/account/loading.tsx"
    );

    expect(existsSync(accountLoadingPath)).toBe(true);
  });

  it("protects AccountPage directly with auth.protect()", async () => {
    const redirectError = new Error("NEXT_REDIRECT:/sign-in");
    mockAuthProtectFunction.mockRejectedValueOnce(redirectError);

    const { default: AccountPage } = await import("@/app/account/page");

    await expect(AccountPage()).rejects.toThrow("NEXT_REDIRECT:/sign-in");
    expect(mockAuthProtectFunction).toHaveBeenCalledTimes(1);
  });

  it("rejects unauthenticated requests to protected player and verification API routes with 401", async () => {
    mockAuthFunction.mockResolvedValue({ userId: null });

    const { PATCH: updatePlayerProfileHandler } = await import(
      "@/app/api/player/profile/route"
    );
    const { POST: syncPlayerHandler } = await import(
      "@/app/api/player/sync/route"
    );
    const { POST: startVerificationHandler } = await import(
      "@/app/api/verification/start/route"
    );
    const { POST: verifyChallengeHandler } = await import(
      "@/app/api/verification/verify/route"
    );

    const allowedOriginHeader = "http://localhost:3000";

    const profileResponse = await updatePlayerProfileHandler(
      new NextRequest("http://localhost:3000/api/player/profile", {
        method: "PATCH",
        headers: { origin: allowedOriginHeader },
      })
    );
    const syncResponse = await syncPlayerHandler(
      new NextRequest("http://localhost:3000/api/player/sync", {
        method: "POST",
        headers: { origin: allowedOriginHeader },
      })
    );
    const startVerificationResponse = await startVerificationHandler(
      new NextRequest("http://localhost:3000/api/verification/start", {
        method: "POST",
        headers: { origin: allowedOriginHeader },
      })
    );
    const verifyChallengeResponse = await verifyChallengeHandler(
      new NextRequest("http://localhost:3000/api/verification/verify", {
        method: "POST",
        headers: { origin: allowedOriginHeader },
      })
    );

    for (const apiResponse of [
      profileResponse,
      syncResponse,
      startVerificationResponse,
      verifyChallengeResponse,
    ]) {
      expect(apiResponse.status).toBe(401);
      expect(apiResponse.headers.get("Access-Control-Allow-Origin")).toBe(
        allowedOriginHeader
      );
      const responseBody = (await apiResponse.json()) as {
        success?: boolean;
        error?: string;
      };
      expect(responseBody.success).toBe(false);
      expect(typeof responseBody.error).toBe("string");
    }
  });
});
