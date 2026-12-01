"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Search } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PlayerAvatar } from "@/components/shared/PlayerAvatar";
import { RatingDeltaBadge } from "@/components/shared/RatingDeltaBadge";
import {
  formatChesscomHandle,
  formatPlayerLocationLabel,
  formatRatingNumber,
} from "@/lib/format/formatPlayerDisplay";
import type { LeaderboardEntry, LeaderboardLocationFilter } from "@/types/leaderboard";

interface PlayersDirectoryGridProperties {
  players: LeaderboardEntry[];
}

export function PlayersDirectoryGrid({
  players,
}: PlayersDirectoryGridProperties) {
  const [searchQuery, setSearchQuery] = useState("");
  const [regionFilter, setRegionFilter] =
    useState<LeaderboardLocationFilter>("all");

  const filteredPlayers = useMemo(() => {
    const normalizedSearch = searchQuery.trim().toLowerCase().replace(/^@/, "");

    return players.filter((playerEntry) => {
      if (regionFilter !== "all" && playerEntry.regionType !== regionFilter) {
        return false;
      }

      if (normalizedSearch.length === 0) {
        return true;
      }

      return (
        playerEntry.fullName.toLowerCase().includes(normalizedSearch) ||
        playerEntry.chesscomUsername.includes(normalizedSearch) ||
        playerEntry.city.toLowerCase().includes(normalizedSearch)
      );
    });
  }, [players, searchQuery, regionFilter]);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <Tabs
          value={regionFilter}
          onValueChange={(nextValue) =>
            setRegionFilter(nextValue as LeaderboardLocationFilter)
          }
          className="w-full sm:w-fit"
        >
          <TabsList
            aria-label="Filter players by region"
            className="h-auto p-1 gap-1 rounded-[6px] border border-outline-variant bg-surface-container w-full sm:w-auto flex"
          >
            <TabsTrigger
              value="all"
              className="flex-1 sm:flex-initial px-4 py-1.5 rounded-[4px] font-label type-label-md text-on-surface-variant data-active:bg-primary data-active:text-on-primary data-[state=active]:bg-primary data-[state=active]:text-on-primary"
            >
              All Players
            </TabsTrigger>
            <TabsTrigger
              value="sierra_leone"
              className="flex-1 sm:flex-initial px-4 py-1.5 rounded-[4px] font-label type-label-md text-on-surface-variant data-active:bg-primary data-active:text-on-primary data-[state=active]:bg-primary data-[state=active]:text-on-primary"
            >
              Sierra Leone
            </TabsTrigger>
            <TabsTrigger
              value="diaspora"
              className="flex-1 sm:flex-initial px-4 py-1.5 rounded-[4px] font-label type-label-md text-on-surface-variant data-active:bg-primary data-active:text-on-primary data-[state=active]:bg-primary data-[state=active]:text-on-primary"
            >
              Diaspora
            </TabsTrigger>
          </TabsList>
        </Tabs>

        <div className="relative w-full sm:w-72">
          <Search
            className="size-4 text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <Input
            type="search"
            aria-label="Search community players"
            placeholder="Filter by name, @handle, or city..."
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            className="pl-9 pr-3 h-10 rounded-[6px] border-outline-variant bg-surface-container font-body type-body-sm shadow-none"
          />
        </div>
      </div>

      {filteredPlayers.length === 0 ? (
        <div className="bg-surface-container border border-outline-variant rounded-[8px] p-10 text-center">
          <p className="font-body type-body-md text-on-surface-variant">
            No community players match your current filter.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredPlayers.map((playerEntry) => (
            <Card
              key={playerEntry.playerId}
              className="bg-surface-container border border-outline-variant rounded-[8px] shadow-none p-5 flex flex-col justify-between gap-4 hover:bg-surface-container-low transition-colors duration-state-change"
            >
              <div className="flex items-center gap-3.5">
                <PlayerAvatar
                  fullName={playerEntry.fullName}
                  avatarUrl={playerEntry.avatarUrl}
                  size="lg"
                />
                <div className="min-w-0">
                  <h2 className="font-headline type-headline-sm text-on-surface truncate">
                    {playerEntry.fullName}
                  </h2>
                  <p className="font-mono type-mono-sm text-on-surface-variant truncate">
                    {formatChesscomHandle(playerEntry.chesscomDisplayUsername)}
                  </p>
                  <p className="font-body type-body-sm text-on-surface-variant mt-0.5">
                    {formatPlayerLocationLabel(
                      playerEntry.city,
                      playerEntry.regionType,
                      "compact"
                    )}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-3 border-t border-outline-variant">
                <div>
                  <span className="font-label type-label-sm text-on-surface-variant block">
                    Rapid Rating
                  </span>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="font-mono type-mono-md font-semibold text-on-surface tabular-nums">
                      {formatRatingNumber(playerEntry.currentRating)}
                    </span>
                    <RatingDeltaBadge
                      ratingChange={playerEntry.ratingChangeSevenDays}
                    />
                  </div>
                </div>

                <div className="text-right">
                  <span className="font-label type-label-sm text-on-surface-variant block">
                    National Rank
                  </span>
                  <span className="font-mono type-mono-md font-semibold text-primary tabular-nums">
                    #{playerEntry.nationalRank}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-end">
                <Link
                  href={`/players/${playerEntry.chesscomUsername}`}
                  className="inline-flex items-center gap-1 font-label type-label-md text-primary hover:text-secondary transition-colors duration-state-change"
                >
                  <span>View Profile</span>
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
