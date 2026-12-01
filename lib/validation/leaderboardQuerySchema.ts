import { z } from "zod";
import { sanitizePlainText } from "@/lib/security/sanitizeInput";
import type { LeaderboardQueryFilters } from "@/types/leaderboard";

const rawLeaderboardQuerySchema = z.object({
  timeControl: z.enum(["rapid", "blitz", "bullet"]).catch("rapid"),
  search: z
    .string()
    .transform((rawValue) => sanitizePlainText(rawValue).slice(0, 60))
    .catch(""),
  location: z.enum(["all", "sierra_leone", "diaspora"]).catch("all"),
  ratingRange: z
    .enum(["all", "2000+", "1800-1999", "under-1800"])
    .catch("all"),
  sort: z.enum(["rating-desc", "rating-asc"]).catch("rating-desc"),
  page: z.coerce.number().int().min(1).max(1000).catch(1),
});

export const DEFAULT_LEADERBOARD_PAGE_SIZE = 20;

export function parseLeaderboardQueryParameters(
  rawParameters: Record<string, string | string[] | undefined>,
  pageSize = DEFAULT_LEADERBOARD_PAGE_SIZE
): LeaderboardQueryFilters {
  const pickSingleParameterValue = (
    parameterValue: string | string[] | undefined
  ): string | undefined => {
    if (Array.isArray(parameterValue)) {
      return parameterValue[0];
    }
    return parameterValue;
  };

  const parsedQuery = rawLeaderboardQuerySchema.parse({
    timeControl: pickSingleParameterValue(rawParameters.timeControl),
    search: pickSingleParameterValue(rawParameters.search) ?? "",
    location: pickSingleParameterValue(rawParameters.location),
    ratingRange: pickSingleParameterValue(rawParameters.ratingRange),
    sort: pickSingleParameterValue(rawParameters.sort),
    page: pickSingleParameterValue(rawParameters.page) ?? "1",
  });

  return {
    timeControl: parsedQuery.timeControl,
    searchQuery: parsedQuery.search,
    locationFilter: parsedQuery.location,
    ratingRangeFilter: parsedQuery.ratingRange,
    sortOrder: parsedQuery.sort,
    pageNumber: parsedQuery.page,
    pageSize,
  };
}
