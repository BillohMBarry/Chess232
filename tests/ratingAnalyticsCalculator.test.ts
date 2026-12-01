import { describe, expect, it } from "vitest";
import {
  buildDailyRatingSnapshots,
  calculateCurrentWinStreak,
  calculateSevenDayRatingChange,
  calculateWinPercentage,
  classifyChesscomGameResult,
  doesLocationContainVerificationCode,
  formatChesscomTimeControlDetail,
  generateAccountVerificationCode,
  normalizeArchiveGamesForPlayer,
} from "@/lib/chesscom/ratingAnalyticsCalculator";
import type { ChesscomRawArchiveGame } from "@/lib/chesscom/chesscomTypes";

describe("Chess.com verification code helpers", () => {
  it("generates uppercase CHESS232 verification codes", () => {
    const verificationCode = generateAccountVerificationCode();
    expect(verificationCode).toMatch(/^CHESS232-[A-Z2-9]{6}$/);
  });

  it("matches verification codes inside Chess.com Location case-insensitively", () => {
    expect(
      doesLocationContainVerificationCode(
        "Freetown, SL · chess232-7k4m9p",
        "CHESS232-7K4M9P"
      )
    ).toBe(true);
    expect(
      doesLocationContainVerificationCode("Freetown, Sierra Leone", "CHESS232-7K4M9P")
    ).toBe(false);
    expect(doesLocationContainVerificationCode(null, "CHESS232-7K4M9P")).toBe(
      false
    );
  });
});

describe("Chess.com game classification & formatting", () => {
  it("classifies win, draw, and loss Chess.com result codes accurately", () => {
    expect(classifyChesscomGameResult("win")).toBe("win");
    expect(classifyChesscomGameResult("agreed")).toBe("draw");
    expect(classifyChesscomGameResult("repetition")).toBe("draw");
    expect(classifyChesscomGameResult("stalemate")).toBe("draw");
    expect(classifyChesscomGameResult("checkmated")).toBe("loss");
    expect(classifyChesscomGameResult("timeout")).toBe("loss");
  });

  it("formats raw Chess.com time_control strings into minutes+increment", () => {
    expect(formatChesscomTimeControlDetail("600")).toBe("10+0");
    expect(formatChesscomTimeControlDetail("900+10")).toBe("15+10");
    expect(formatChesscomTimeControlDetail("180+2")).toBe("3+2");
  });

  it("calculates rounded win percentages safely", () => {
    expect(calculateWinPercentage(64, 100)).toBe(64);
    expect(calculateWinPercentage(0, 0)).toBe(0);
  });
});

describe("Archive normalization, snapshots, 7-day movement, and win streak", () => {
  const sampleArchiveGames: ChesscomRawArchiveGame[] = [
    {
      url: "https://www.chess.com/game/live/1",
      end_time: Math.floor(new Date("2026-11-18T12:00:00Z").getTime() / 1000),
      rated: true,
      time_class: "rapid",
      time_control: "600",
      white: { username: "AnsuSL_232", rating: 2130, result: "win" },
      black: { username: "OpponentOne", rating: 2100, result: "resigned" },
    },
    {
      url: "https://www.chess.com/game/live/2",
      end_time: Math.floor(new Date("2026-11-26T12:00:00Z").getTime() / 1000),
      rated: true,
      time_class: "rapid",
      time_control: "600",
      white: { username: "OpponentTwo", rating: 2115, result: "checkmated" },
      black: { username: "AnsuSL_232", rating: 2140, result: "win" },
    },
    {
      url: "https://www.chess.com/game/live/3",
      end_time: Math.floor(new Date("2026-11-29T15:00:00Z").getTime() / 1000),
      rated: true,
      time_class: "rapid",
      time_control: "900+10",
      white: { username: "AnsuSL_232", rating: 2148, result: "win" },
      black: { username: "OpponentThree", rating: 2120, result: "timeout" },
    },
    {
      url: "https://www.chess.com/game/live/4",
      end_time: Math.floor(new Date("2026-11-29T16:00:00Z").getTime() / 1000),
      rated: false, // Unrated game should be ignored
      time_class: "rapid",
      time_control: "600",
      white: { username: "AnsuSL_232", rating: 2148, result: "resigned" },
      black: { username: "FriendlyOpponent", rating: 1900, result: "win" },
    },
  ];

  it("normalizes rated games, computes sequential rating deltas, snapshots, 7d delta, and streaks", () => {
    const normalizedGames = normalizeArchiveGamesForPlayer(
      sampleArchiveGames,
      "ansusl_232"
    );

    expect(normalizedGames).toHaveLength(3);
    expect(normalizedGames[0].ratingDelta).toBeNull();
    expect(normalizedGames[1].ratingDelta).toBe(10);
    expect(normalizedGames[2].ratingDelta).toBe(8);

    const dailySnapshots = buildDailyRatingSnapshots(normalizedGames);
    expect(dailySnapshots).toHaveLength(3);
    expect(dailySnapshots[2]).toEqual({
      timeControl: "rapid",
      snapshotDate: "2026-11-29",
      rating: 2148,
    });

    const referenceNowMs = new Date("2026-11-29T18:00:00Z").getTime();
    expect(
      calculateSevenDayRatingChange(normalizedGames, "rapid", referenceNowMs)
    ).toBe(18);
    expect(calculateCurrentWinStreak(normalizedGames, "rapid")).toBe(3);
  });
});
