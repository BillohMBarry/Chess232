import Link from "next/link";
import { Button } from "@/components/ui/button";
import { formatIntegerCount } from "@/lib/format/formatPlayerDisplay";
import type { LeaderboardQueryFilters } from "@/types/leaderboard";

interface LeaderboardPaginationProperties {
  activeFilters: LeaderboardQueryFilters;
  totalFilteredCount: number;
  pageNumber: number;
  pageSize: number;
  totalPages: number;
  visibleCount: number;
}

function buildLeaderboardPageHref(
  activeFilters: LeaderboardQueryFilters,
  targetPageNumber: number
): string {
  const queryParams = new URLSearchParams();

  if (activeFilters.timeControl !== "rapid") {
    queryParams.set("timeControl", activeFilters.timeControl);
  }
  if (activeFilters.searchQuery) {
    queryParams.set("search", activeFilters.searchQuery);
  }
  if (activeFilters.locationFilter !== "all") {
    queryParams.set("location", activeFilters.locationFilter);
  }
  if (activeFilters.ratingRangeFilter !== "all") {
    queryParams.set("ratingRange", activeFilters.ratingRangeFilter);
  }
  if (activeFilters.sortOrder !== "rating-desc") {
    queryParams.set("sort", activeFilters.sortOrder);
  }
  if (targetPageNumber > 1) {
    queryParams.set("page", String(targetPageNumber));
  }

  const serializedQuery = queryParams.toString();
  return serializedQuery ? `/leaderboard?${serializedQuery}` : "/leaderboard";
}

export function LeaderboardPagination({
  activeFilters,
  totalFilteredCount,
  pageNumber,
  pageSize,
  totalPages,
  visibleCount,
}: LeaderboardPaginationProperties) {
  const firstVisibleIndex =
    totalFilteredCount === 0 ? 0 : (pageNumber - 1) * pageSize + 1;
  const lastVisibleIndex =
    totalFilteredCount === 0 ? 0 : firstVisibleIndex + visibleCount - 1;

  const pageNumbersToRender: number[] = [];
  const startPage = Math.max(1, pageNumber - 1);
  const endPage = Math.min(totalPages, startPage + 2);
  for (let current = startPage; current <= endPage; current += 1) {
    pageNumbersToRender.push(current);
  }

  return (
    <div className="px-4 md:px-5 py-4 bg-surface-container-low border-t border-outline-variant flex flex-col sm:flex-row items-center justify-between gap-4">
      <span className="font-body type-body-sm text-on-surface-variant">
        Showing{" "}
        <span className="font-mono font-semibold text-on-surface tabular-nums">
          {firstVisibleIndex}–{lastVisibleIndex}
        </span>{" "}
        of{" "}
        <span className="font-mono font-semibold text-on-surface tabular-nums">
          {formatIntegerCount(totalFilteredCount)}
        </span>{" "}
        verified players
      </span>

      <div className="flex items-center gap-2">
        {pageNumber > 1 ? (
          <Button
            asChild
            variant="outline"
            size="sm"
            className="rounded-[6px] border-outline-variant bg-surface-container text-on-surface hover:bg-surface-container-high font-label type-label-sm"
          >
            <Link href={buildLeaderboardPageHref(activeFilters, pageNumber - 1)}>
              Previous
            </Link>
          </Button>
        ) : (
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled
            className="rounded-[6px] border-outline-variant bg-surface-container-high text-on-surface-variant font-label type-label-sm"
          >
            Previous
          </Button>
        )}

        {pageNumbersToRender.map((pageOption) =>
          pageOption === pageNumber ? (
            <span
              key={pageOption}
              aria-current="page"
              className="inline-flex items-center justify-center h-7 min-w-7 px-2.5 rounded-[6px] bg-primary text-on-primary font-mono type-mono-sm"
            >
              {pageOption}
            </span>
          ) : (
            <Button
              key={pageOption}
              asChild
              variant="outline"
              size="sm"
              className="h-7 min-w-7 px-2.5 rounded-[6px] border-outline-variant bg-surface-container text-on-surface hover:bg-surface-container-high font-mono type-mono-sm"
            >
              <Link href={buildLeaderboardPageHref(activeFilters, pageOption)}>
                {pageOption}
              </Link>
            </Button>
          )
        )}

        {pageNumber < totalPages ? (
          <Button
            asChild
            variant="outline"
            size="sm"
            className="rounded-[6px] border-outline-variant bg-surface-container text-on-surface hover:bg-surface-container-high font-label type-label-sm"
          >
            <Link href={buildLeaderboardPageHref(activeFilters, pageNumber + 1)}>
              Next
            </Link>
          </Button>
        ) : (
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled
            className="rounded-[6px] border-outline-variant bg-surface-container-high text-on-surface-variant font-label type-label-sm"
          >
            Next
          </Button>
        )}
      </div>
    </div>
  );
}
