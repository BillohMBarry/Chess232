"use client";

import { useEffect, useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import posthog from "posthog-js";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { TimeControlTabs } from "@/components/shared/TimeControlTabs";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import type { ChessTimeControl } from "@/types/chess";
import type { LeaderboardQueryFilters } from "@/types/leaderboard";

interface LeaderboardFilterBarProperties {
  activeFilters: LeaderboardQueryFilters;
}

export function LeaderboardFilterBar({
  activeFilters,
}: LeaderboardFilterBarProperties) {
  const router = useRouter();
  const currentPathname = usePathname();
  const currentSearchParams = useSearchParams();
  const [, startTransition] = useTransition();

  const [searchInputText, setSearchInputText] = useState(
    activeFilters.searchQuery
  );
  const debouncedSearchInput = useDebouncedValue(searchInputText, 300);

  const updateUrlFilterParameters = (
    parameterUpdates: Record<string, string | null>
  ) => {
    const trackedFilterNames = ["timeControl", "location", "ratingRange", "sort"];
    for (const [filterName, filterValue] of Object.entries(parameterUpdates)) {
      if (trackedFilterNames.includes(filterName) && filterValue) {
        posthog.capture("leaderboard_filter_changed", {
          filter_name: filterName,
          filter_value: filterValue,
        });
      }
    }

    const nextSearchParams = new URLSearchParams(currentSearchParams.toString());

    for (const [parameterName, parameterValue] of Object.entries(
      parameterUpdates
    )) {
      if (
        parameterValue === null ||
        parameterValue === "" ||
        parameterValue === "all" ||
        (parameterName === "sort" && parameterValue === "rating-desc") ||
        (parameterName === "page" && parameterValue === "1")
      ) {
        nextSearchParams.delete(parameterName);
      } else {
        nextSearchParams.set(parameterName, parameterValue);
      }
    }

    const queryString = nextSearchParams.toString();
    const targetUrl = queryString
      ? `${currentPathname}?${queryString}`
      : currentPathname;

    startTransition(() => {
      router.replace(targetUrl, { scroll: false });
    });
  };

  useEffect(() => {
    const trimmedDebouncedSearch = debouncedSearchInput.trim();
    if (trimmedDebouncedSearch !== activeFilters.searchQuery) {
      updateUrlFilterParameters({
        search: trimmedDebouncedSearch || null,
        page: "1",
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearchInput]);

  return (
    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
      <TimeControlTabs
        activeTimeControl={activeFilters.timeControl}
        onTimeControlChange={(nextTimeControl: ChessTimeControl) =>
          updateUrlFilterParameters({
            timeControl: nextTimeControl,
            page: "1",
          })
        }
        ariaLabel="Time control categories"
        fullWidthOnMobile
      />

      <div className="flex flex-col sm:flex-row sm:flex-wrap lg:flex-nowrap items-stretch sm:items-center gap-2.5 md:gap-3">
        <div className="relative flex-1 sm:flex-initial">
          <Search
            className="size-4 text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <Input
            type="search"
            aria-label="Search player or Chess.com username"
            placeholder="Search player or @username..."
            value={searchInputText}
            onChange={(event) => setSearchInputText(event.target.value)}
            className="pl-9 pr-3 h-10 w-full sm:w-56 rounded-[6px] border-outline-variant bg-surface-container font-body type-body-sm text-on-surface placeholder:text-outline shadow-none"
          />
        </div>

        <div className="grid grid-cols-2 sm:flex sm:items-center gap-2.5 md:gap-3">
          <Select
            value={activeFilters.locationFilter}
            onValueChange={(nextLocation) =>
              updateUrlFilterParameters({ location: nextLocation, page: "1" })
            }
          >
            <SelectTrigger
              aria-label="Filter by location"
              className="h-10 w-full sm:w-[145px] rounded-[6px] border-outline-variant bg-surface-container font-body type-body-sm text-on-surface shadow-none"
            >
              <SelectValue placeholder="All Locations" />
            </SelectTrigger>
            <SelectContent className="bg-surface-container border-outline-variant">
              <SelectItem value="all">All Locations</SelectItem>
              <SelectItem value="sierra_leone">Sierra Leone</SelectItem>
              <SelectItem value="diaspora">Diaspora</SelectItem>
            </SelectContent>
          </Select>

          <Select
            value={activeFilters.ratingRangeFilter}
            onValueChange={(nextRatingRange) =>
              updateUrlFilterParameters({
                ratingRange: nextRatingRange,
                page: "1",
              })
            }
          >
            <SelectTrigger
              aria-label="Filter by rating range"
              className="h-10 w-full sm:w-[138px] rounded-[6px] border-outline-variant bg-surface-container font-body type-body-sm text-on-surface shadow-none"
            >
              <SelectValue placeholder="All Ratings" />
            </SelectTrigger>
            <SelectContent className="bg-surface-container border-outline-variant">
              <SelectItem value="all">All Ratings</SelectItem>
              <SelectItem value="2000+">2000+</SelectItem>
              <SelectItem value="1800-1999">1800 – 1999</SelectItem>
              <SelectItem value="under-1800">Under 1800</SelectItem>
            </SelectContent>
          </Select>

          <Select
            value={activeFilters.sortOrder}
            onValueChange={(nextSortOrder) =>
              updateUrlFilterParameters({ sort: nextSortOrder, page: "1" })
            }
          >
            <SelectTrigger
              aria-label="Sort leaderboard"
              className="col-span-2 sm:col-span-1 h-10 w-full sm:w-[190px] rounded-[6px] border-outline-variant bg-surface-container font-body type-body-sm text-on-surface shadow-none"
            >
              <SelectValue placeholder="Sort: Rating (High–Low)" />
            </SelectTrigger>
            <SelectContent className="bg-surface-container border-outline-variant">
              <SelectItem value="rating-desc">
                Sort: Rating (High–Low)
              </SelectItem>
              <SelectItem value="rating-asc">
                Sort: Rating (Low–High)
              </SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
    </div>
  );
}
