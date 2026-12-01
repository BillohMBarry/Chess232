import { describe, expect, it } from "vitest";
import {
  escapePostgrestIlikePattern,
  sanitizeChesscomUsername,
  sanitizePlainText,
} from "@/lib/security/sanitizeInput";
import {
  extractValidationFieldErrors,
  startVerificationSchema,
  updatePlayerProfileSchema,
} from "@/lib/validation/playerSchemas";
import { parseLeaderboardQueryParameters } from "@/lib/validation/leaderboardQuerySchema";

describe("XSS input sanitization", () => {
  it("strips script tags and HTML markup completely", () => {
    expect(
      sanitizePlainText("<script>alert('xss')</script>Ansumana <b>Kamara</b>")
    ).toBe("Ansumana Kamara");
  });

  it("normalizes Chess.com usernames by removing leading @ and lowercasing", () => {
    expect(sanitizeChesscomUsername("  @AnsuSL_232  ")).toBe("ansusl_232");
  });

  it("escapes PostgREST filter wildcards and grouping characters", () => {
    expect(escapePostgrestIlikePattern("salone%_king(admin),test")).toBe(
      "salonekingadmintest"
    );
  });
});

describe("Player verification & profile Zod schemas", () => {
  it("accepts valid Sierra Leone and diaspora onboarding submissions", () => {
    const validationResult = startVerificationSchema.safeParse({
      fullName: "Fatmata Sesay",
      city: "Bo",
      regionType: "sierra_leone",
      chesscomUsername: "@FatmataChess",
    });

    expect(validationResult.success).toBe(true);
    if (validationResult.success) {
      expect(validationResult.data.chesscomUsername).toBe("fatmatachess");
    }
  });

  it("rejects malformed usernames and returns structured field errors", () => {
    const validationResult = startVerificationSchema.safeParse({
      fullName: "A",
      city: "Freetown",
      regionType: "sierra_leone",
      chesscomUsername: "bad handle!!",
    });

    expect(validationResult.success).toBe(false);
    if (!validationResult.success) {
      const fieldErrors = extractValidationFieldErrors(validationResult.error);
      expect(fieldErrors.fullName).toBeDefined();
      expect(fieldErrors.chesscomUsername).toBeDefined();
    }
  });

  it("sanitizes profile update payloads", () => {
    const validationResult = updatePlayerProfileSchema.safeParse({
      fullName: "  Ibrahim   Koroma ",
      city: "London",
      regionType: "diaspora",
    });

    expect(validationResult.success).toBe(true);
    if (validationResult.success) {
      expect(validationResult.data.fullName).toBe("Ibrahim Koroma");
    }
  });
});

describe("Leaderboard URL query parsing", () => {
  it("falls back safely on invalid query parameters", () => {
    const parsedFilters = parseLeaderboardQueryParameters({
      timeControl: "classical",
      location: "mars",
      ratingRange: "9999+",
      sort: "hacked",
      page: "-5",
      search: "<script>bad</script>Freetown",
    });

    expect(parsedFilters.timeControl).toBe("rapid");
    expect(parsedFilters.locationFilter).toBe("all");
    expect(parsedFilters.ratingRangeFilter).toBe("all");
    expect(parsedFilters.sortOrder).toBe("rating-desc");
    expect(parsedFilters.pageNumber).toBe(1);
    expect(parsedFilters.searchQuery).toBe("Freetown");
  });
});
