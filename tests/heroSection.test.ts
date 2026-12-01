import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  buildHeroStatisticCardItems,
  DEFAULT_HERO_COMMUNITY_STATISTICS,
} from "@/features/home/components/heroStatisticCards";
import type { CommunityStatisticsSummary } from "@/types/leaderboard";

describe("HeroSection statistics cards and CSS contract", () => {
  it("formats sample community statistics with games tracked as the primary card", () => {
    const heroStatisticCards = buildHeroStatisticCardItems(
      DEFAULT_HERO_COMMUNITY_STATISTICS
    );

    expect(heroStatisticCards).toHaveLength(3);
    expect(heroStatisticCards[0]).toMatchObject({
      identifier: "games-tracked",
      formattedValue: "7,534",
      caption: "Synced via Chess.com",
    });
    expect(heroStatisticCards[1]).toMatchObject({
      identifier: "highest-rapid-rating",
      formattedValue: "2,148",
      caption: "Top Rapid · @AnsuSL_232",
    });
    expect(heroStatisticCards[2]).toMatchObject({
      identifier: "registered-players",
      formattedValue: "8",
      caption: "Registered players · Preview",
    });
  });

  it("handles live statistics with missing top rating holder gracefully", () => {
    const liveCommunityStatistics: CommunityStatisticsSummary = {
      registeredPlayersCount: 42,
      highestRapidRating: null,
      highestRapidHolderUsername: null,
      totalGamesTrackedCount: 18420,
      activePlayersThirtyDaysCount: 19,
      lastSyncedAt: "2026-11-29T18:00:00.000Z",
      isSampleData: false,
    };

    const heroStatisticCards = buildHeroStatisticCardItems(
      liveCommunityStatistics
    );

    expect(heroStatisticCards[0]?.formattedValue).toBe("18,420");
    expect(heroStatisticCards[1]).toMatchObject({
      formattedValue: "Unrated",
      caption: "Top national Rapid rating",
    });
    expect(heroStatisticCards[2]).toMatchObject({
      formattedValue: "42",
      caption: "Verified Sierra Leone players",
    });
  });

  it("keeps oscillation keyframes, reduced motion opt-in, and overflow clipping in HeroSection.css", () => {
    const heroStylesheetPath = path.resolve(
      process.cwd(),
      "features/home/components/HeroSection.css"
    );
    const heroStylesheetContent = readFileSync(heroStylesheetPath, "utf8");

    expect(heroStylesheetContent).toContain("translateX(-12px)");
    expect(heroStylesheetContent).toContain("translateX(12px)");
    expect(heroStylesheetContent).toContain("4s ease-in-out infinite");
    expect(heroStylesheetContent).toContain(
      "@media (prefers-reduced-motion: no-preference)"
    );
    expect(heroStylesheetContent).toContain("overflow-x: clip");
    expect(heroStylesheetContent).toContain("object-fit: cover");
    expect(heroStylesheetContent).toContain("hero-statistic-slide-enter");
  });

  it("auto-rotates the three hero statistics without rendering a pause button", () => {
    const floatingCardPath = path.resolve(
      process.cwd(),
      "features/home/components/HeroFloatingStatisticsCard.tsx"
    );
    const floatingCardSource = readFileSync(floatingCardPath, "utf8");

    expect(floatingCardSource).toContain(
      "HERO_STATISTIC_ROTATION_INTERVAL_MS"
    );
    expect(floatingCardSource).toContain(
      "(previousCardIndex + 1) % statisticCardItems.length"
    );
    expect(floatingCardSource).not.toContain(
      "Pause statistics card animation"
    );
    expect(floatingCardSource).not.toContain("Play statistics card animation");
  });
});
