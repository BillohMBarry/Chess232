import { describe, expect, it } from "vitest";
import {
  VERIFICATION_VERIFY_COOLDOWN_SECONDS,
  calculateNextAutoRetryDelaySeconds,
  calculateNextVerifyAvailableAtIso,
  calculateRemainingSecondsFromIso,
  calculateServerClockOffsetMilliseconds,
  formatAccessibleDurationText,
  formatCountdownMinutesAndSeconds,
  formatIsoDurationSeconds,
} from "@/lib/verification/verificationTiming";

describe("Verification countdown and retry timing helpers", () => {
  it("formats countdown durations as zero-padded MM:SS with safe clamping", () => {
    expect(formatCountdownMinutesAndSeconds(1800)).toBe("30:00");
    expect(formatCountdownMinutesAndSeconds(299)).toBe("04:59");
    expect(formatCountdownMinutesAndSeconds(9)).toBe("00:09");
    expect(formatCountdownMinutesAndSeconds(0)).toBe("00:00");
    expect(formatCountdownMinutesAndSeconds(-45)).toBe("00:00");
  });

  it("formats ISO 8601 duration strings for semantic <time> elements", () => {
    expect(formatIsoDurationSeconds(1785)).toBe("PT29M45S");
    expect(formatIsoDurationSeconds(300)).toBe("PT5M");
    expect(formatIsoDurationSeconds(20)).toBe("PT20S");
    expect(formatIsoDurationSeconds(0)).toBe("PT0S");
  });

  it("formats accessible human-readable duration strings", () => {
    expect(formatAccessibleDurationText(300)).toContain("5 minutes");
    expect(formatAccessibleDurationText(65)).toContain("1 minute");
    expect(formatAccessibleDurationText(65)).toContain("5 seconds");
    expect(formatAccessibleDurationText(0)).toContain("0 seconds");
  });

  it("computes remaining seconds accurately against a reference timestamp", () => {
    const referenceNowMilliseconds = Date.parse("2026-11-30T12:00:00.000Z");

    expect(
      calculateRemainingSecondsFromIso(
        "2026-11-30T12:30:00.000Z",
        referenceNowMilliseconds
      )
    ).toBe(1800);
    expect(
      calculateRemainingSecondsFromIso(
        "2026-11-30T12:00:00.200Z",
        referenceNowMilliseconds
      )
    ).toBe(1);
    expect(
      calculateRemainingSecondsFromIso(
        "2026-11-30T11:59:59.000Z",
        referenceNowMilliseconds
      )
    ).toBe(0);
    expect(
      calculateRemainingSecondsFromIso("not-a-date", referenceNowMilliseconds)
    ).toBe(0);
  });

  it("computes client-to-server clock offset safely", () => {
    const serverIso = "2026-11-30T12:05:00.000Z";
    const laggingClientMilliseconds = Date.parse("2026-11-30T12:00:00.000Z");

    expect(
      calculateServerClockOffsetMilliseconds(
        serverIso,
        laggingClientMilliseconds
      )
    ).toBe(5 * 60 * 1000);
    expect(calculateServerClockOffsetMilliseconds(null, 1000)).toBe(0);
    expect(calculateServerClockOffsetMilliseconds("invalid", 1000)).toBe(0);
  });

  it("derives next verification cooldown timestamp only when cooldown is still active", () => {
    const referenceNowMilliseconds = Date.parse("2026-11-30T12:00:10.000Z");

    expect(
      calculateNextVerifyAvailableAtIso(
        "2026-11-30T12:00:00.000Z",
        VERIFICATION_VERIFY_COOLDOWN_SECONDS,
        referenceNowMilliseconds
      )
    ).toBe("2026-11-30T12:00:20.000Z");

    expect(
      calculateNextVerifyAvailableAtIso(
        "2026-11-30T11:59:40.000Z",
        VERIFICATION_VERIFY_COOLDOWN_SECONDS,
        referenceNowMilliseconds
      )
    ).toBeNull();
  });

  it("applies bounded exponential backoff schedule and respects server retry floors", () => {
    expect(calculateNextAutoRetryDelaySeconds(1)).toBe(20);
    expect(calculateNextAutoRetryDelaySeconds(2)).toBe(30);
    expect(calculateNextAutoRetryDelaySeconds(3)).toBe(45);
    expect(calculateNextAutoRetryDelaySeconds(4)).toBe(60);
    expect(calculateNextAutoRetryDelaySeconds(8)).toBe(60);
    expect(calculateNextAutoRetryDelaySeconds(1, 35)).toBe(35);
  });
});
