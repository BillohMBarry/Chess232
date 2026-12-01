"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { PageContainer } from "@/components/layout/PageContainer";
import { PlayerAvatar } from "@/components/shared/PlayerAvatar";
import { RankBadge } from "@/components/shared/RankBadge";
import { RatingDeltaBadge } from "@/components/shared/RatingDeltaBadge";
import { TimeControlTabs } from "@/components/shared/TimeControlTabs";
import {
  formatChesscomHandle,
  formatPlayerLocationLabel,
  formatRatingNumber,
} from "@/lib/format/formatPlayerDisplay";
import { TIME_CONTROL_LABELS, type ChessTimeControl } from "@/types/chess";
import type { LeaderboardEntry } from "@/types/leaderboard";
import { cn } from "@/lib/utils";

interface FeaturedLeaderboardSectionProperties {
  entriesByTimeControl: Record<ChessTimeControl, LeaderboardEntry[]>;
}

export function FeaturedLeaderboardSection({
  entriesByTimeControl,
}: FeaturedLeaderboardSectionProperties) {
  const [selectedTimeControl, setSelectedTimeControl] =
    useState<ChessTimeControl>("rapid");

  const activeLeaderboardEntries =
    entriesByTimeControl[selectedTimeControl] ?? [];
  const activeTimeControlLabel = TIME_CONTROL_LABELS[selectedTimeControl];

  return (
    <section className="py-10 md:py-14">
      <PageContainer>
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 md:gap-6 mb-5 md:mb-6">
          <div>
            <h2 className="font-headline type-headline-lg-mobile md:type-headline-lg text-on-surface mb-1">
              Featured Leaderboard
            </h2>
            <p className="font-body type-body-sm md:type-body-md text-on-surface-variant">
              Top five verified Sierra Leonean players by Chess.com time
              control.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 md:gap-4">
            <TimeControlTabs
              activeTimeControl={selectedTimeControl}
              onTimeControlChange={setSelectedTimeControl}
              ariaLabel="Featured leaderboard time control"
              fullWidthOnMobile
            />

            <Link
              href={`/leaderboard?timeControl=${selectedTimeControl}`}
              className="hidden md:inline-flex items-center gap-1 font-label type-label-lg text-primary hover:text-secondary transition-colors duration-state-change shrink-0"
            >
              <span>View Full Leaderboard</span>
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
        </div>

        {activeLeaderboardEntries.length === 0 ? (
          <div className="bg-surface-container border border-outline-variant rounded-[8px] p-8 text-center">
            <p className="font-body type-body-md text-on-surface-variant mb-4">
              No verified players are ranked in {activeTimeControlLabel} yet. Be
              the first to claim your Chess.com account!
            </p>
            <Link
              href="/join"
              className="inline-flex items-center gap-1 font-label type-label-lg text-primary hover:text-secondary"
            >
              <span>Join the Community</span>
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div
              tabIndex={0}
              role="region"
              aria-label={`Top 5 Sierra Leone ${activeTimeControlLabel} rankings`}
              className="hidden md:block bg-surface-container border border-outline-variant rounded-[8px] overflow-x-auto focus-visible:outline-2 focus-visible:outline-ring"
            >
              <Table>
                <TableHeader className="bg-surface-container-high border-b border-outline-variant">
                  <TableRow className="hover:bg-transparent">
                    <TableHead scope="col" className="py-3.5 px-5 w-20 text-on-surface-variant font-label type-label-sm uppercase tracking-wider">
                      Rank
                    </TableHead>
                    <TableHead scope="col" className="py-3.5 px-5 text-on-surface-variant font-label type-label-sm uppercase tracking-wider">
                      Player
                    </TableHead>
                    <TableHead scope="col" className="py-3.5 px-5 text-on-surface-variant font-label type-label-sm uppercase tracking-wider">
                      Chess.com Username
                    </TableHead>
                    <TableHead scope="col" className="py-3.5 px-5 text-right text-on-surface-variant font-label type-label-sm uppercase tracking-wider">
                      {activeTimeControlLabel} Rating
                    </TableHead>
                    <TableHead scope="col" className="py-3.5 px-5 text-right text-on-surface-variant font-label type-label-sm uppercase tracking-wider">
                      Movement
                    </TableHead>
                    <TableHead scope="col" className="py-3.5 px-5 text-right text-on-surface-variant font-label type-label-sm uppercase tracking-wider">
                      Profile
                    </TableHead>
                  </TableRow>
                </TableHeader>

                <TableBody className="divide-y divide-outline-variant">
                  {activeLeaderboardEntries.map((entry) => (
                    <TableRow
                      key={entry.playerId}
                      className={cn(
                        "transition-colors duration-state-change border-outline-variant",
                        entry.nationalRank === 1
                          ? "bg-accent-container/25 hover:bg-surface-container-low"
                          : entry.nationalRank <= 3
                            ? "bg-surface-container-low hover:bg-surface-container-high/40"
                            : "hover:bg-surface-container-low"
                      )}
                    >
                      <TableCell className="py-4 px-5">
                        <RankBadge nationalRank={entry.nationalRank} />
                      </TableCell>
                      <TableCell className="py-4 px-5">
                        <div className="flex items-center gap-3">
                          <PlayerAvatar
                            fullName={entry.fullName}
                            avatarUrl={entry.avatarUrl}
                            size="sm"
                          />
                          <div>
                            <Link
                              href={`/players/${entry.chesscomUsername}`}
                              className="font-body type-body-md font-bold text-on-surface hover:text-primary block transition-colors duration-state-change"
                            >
                              {entry.fullName}
                            </Link>
                            <span className="font-body type-body-sm text-on-surface-variant">
                              {formatPlayerLocationLabel(
                                entry.city,
                                entry.regionType,
                                "compact"
                              )}
                            </span>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="py-4 px-5">
                        <span className="font-mono type-mono-md text-on-surface-variant">
                          {formatChesscomHandle(entry.chesscomDisplayUsername)}
                        </span>
                      </TableCell>
                      <TableCell className="py-4 px-5 text-right">
                        <span className="font-mono type-mono-md font-semibold text-on-surface tabular-nums">
                          {formatRatingNumber(entry.currentRating)}
                        </span>
                      </TableCell>
                      <TableCell className="py-4 px-5 text-right">
                        <RatingDeltaBadge
                          ratingChange={entry.ratingChangeSevenDays}
                        />
                      </TableCell>
                      <TableCell className="py-4 px-5 text-right">
                        <Link
                          href={`/players/${entry.chesscomUsername}`}
                          className="font-label type-label-md text-primary hover:text-secondary transition-colors duration-state-change"
                        >
                          View Profile
                        </Link>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            {/* Mobile Compact Cards */}
            <div className="flex flex-col gap-3 md:hidden">
              {activeLeaderboardEntries.map((entry) => (
                <Link
                  key={entry.playerId}
                  href={`/players/${entry.chesscomUsername}`}
                  className={cn(
                    "border border-outline-variant rounded-[8px] p-3.5 flex items-center justify-between gap-3 transition-colors duration-state-change",
                    entry.nationalRank === 1
                      ? "bg-accent-container/25"
                      : "bg-surface-container"
                  )}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <RankBadge nationalRank={entry.nationalRank} />
                    <PlayerAvatar
                      fullName={entry.fullName}
                      avatarUrl={entry.avatarUrl}
                      size="sm"
                    />
                    <div className="min-w-0">
                      <span className="font-body type-body-md font-bold text-on-surface block truncate">
                        {entry.fullName}
                      </span>
                      <span className="font-mono type-mono-sm text-on-surface-variant block truncate">
                        {formatChesscomHandle(entry.chesscomDisplayUsername)}
                      </span>
                    </div>
                  </div>
                  <div className="text-right shrink-0 flex flex-col items-end gap-0.5">
                    <span className="font-mono type-mono-md font-semibold text-on-surface tabular-nums">
                      {formatRatingNumber(entry.currentRating)}
                    </span>
                    <RatingDeltaBadge
                      ratingChange={entry.ratingChangeSevenDays}
                    />
                  </div>
                </Link>
              ))}

              <Link
                href={`/leaderboard?timeControl=${selectedTimeControl}`}
                className="inline-flex items-center justify-center gap-1.5 py-2.5 font-label type-label-lg text-primary"
              >
                <span>View Full Leaderboard</span>
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </div>
          </>
        )}
      </PageContainer>
    </section>
  );
}
