"use client";

import { Clock, Timer, Zap } from "lucide-react";
import { RatingDeltaBadge } from "@/components/shared/RatingDeltaBadge";
import {
  formatIntegerCount,
  formatRatingNumber,
} from "@/lib/format/formatPlayerDisplay";
import {
  CHESS_TIME_CONTROLS,
  TIME_CONTROL_LABELS,
  type ChessTimeControl,
} from "@/types/chess";
import type { PlayerTimeControlRating } from "@/types/player";
import { cn } from "@/lib/utils";

interface PlayerRatingCardsGridProperties {
  ratingsByTimeControl: Record<ChessTimeControl, PlayerTimeControlRating>;
  selectedTimeControl: ChessTimeControl;
  onSelectTimeControl: (nextControl: ChessTimeControl) => void;
}

const timeControlIconMap = {
  rapid: Clock,
  blitz: Zap,
  bullet: Timer,
} as const;

function NationalRankLabel({
  nationalRank,
  className,
}: {
  nationalRank: number | null;
  className?: string;
}) {
  if (nationalRank === null) {
    return (
      <span
        className={cn(
          "font-mono type-mono-sm bg-surface-container-high text-on-surface-variant px-2.5 py-0.5 rounded-[4px] shrink-0",
          className
        )}
      >
        Unranked
      </span>
    );
  }

  return (
    <span
      className={cn(
        "font-mono type-mono-sm bg-accent-container text-on-accent-container px-2.5 py-0.5 rounded-[4px] font-semibold tabular-nums shrink-0",
        className
      )}
    >
      #{nationalRank} National
    </span>
  );
}

export function PlayerRatingCardsGrid({
  ratingsByTimeControl,
  selectedTimeControl,
  onSelectTimeControl,
}: PlayerRatingCardsGridProperties) {
  return (
    <section
      aria-label="Ratings by time control. Select a time control to update the rating chart."
      className="grid grid-cols-1 md:grid-cols-3 gap-3 md:gap-6 items-stretch"
    >
      {CHESS_TIME_CONTROLS.map((timeControl) => {
        const ratingStats = ratingsByTimeControl[timeControl];
        const TimeControlIcon = timeControlIconMap[timeControl];
        const isSelected = selectedTimeControl === timeControl;

        return (
          <button
            key={timeControl}
            type="button"
            onClick={() => onSelectTimeControl(timeControl)}
            aria-pressed={isSelected}
            className={cn(
              "text-left rounded-[8px] border bg-surface-container p-4 md:p-6 flex flex-row md:flex-col items-center md:items-stretch justify-between gap-3 h-full transition-[background-color,border-color,box-shadow] duration-state-change focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
              isSelected
                ? "border-primary ring-1 ring-primary"
                : "border-outline-variant hover:border-outline hover:bg-surface-container-low"
            )}
          >
            <span className="flex flex-col gap-1.5 md:gap-3 flex-1 min-w-0">
              <span className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-2">
                  <TimeControlIcon
                    className="size-4 text-primary"
                    aria-hidden="true"
                  />
                  <span
                    className={cn(
                      "font-label type-label-md uppercase tracking-wider",
                      isSelected ? "text-on-surface" : "text-on-surface-variant"
                    )}
                  >
                    {TIME_CONTROL_LABELS[timeControl]}
                  </span>
                </span>

                <NationalRankLabel
                  nationalRank={ratingStats.nationalRank}
                  className="hidden md:inline-flex"
                />
              </span>

              <span className="flex items-baseline gap-2.5 md:gap-3">
                <span className="font-mono type-mono-lg text-on-surface tabular-nums">
                  {formatRatingNumber(ratingStats.currentRating)}
                </span>
                {ratingStats.currentRating !== null ? (
                  <RatingDeltaBadge
                    ratingChange={ratingStats.ratingChangeSevenDays}
                  />
                ) : null}
              </span>

              <span className="font-body type-body-sm text-on-surface-variant tabular-nums">
                {formatIntegerCount(ratingStats.totalGamesCount)} games
                {ratingStats.peakRating !== null
                  ? ` · Peak ${formatRatingNumber(ratingStats.peakRating)}`
                  : ""}
              </span>
            </span>

            <NationalRankLabel
              nationalRank={ratingStats.nationalRank}
              className="md:hidden py-1"
            />
          </button>
        );
      })}
    </section>
  );
}
