"use client";

import { Clock, Timer, Zap } from "lucide-react";
import { Card } from "@/components/ui/card";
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

export function PlayerRatingCardsGrid({
  ratingsByTimeControl,
  selectedTimeControl,
  onSelectTimeControl,
}: PlayerRatingCardsGridProperties) {
  return (
    <section
      aria-label="Ratings by time control"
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
            className="text-left focus-visible:outline-2 focus-visible:outline-ring rounded-[8px]"
          >
            <Card
              className={cn(
                "bg-surface-container rounded-[8px] shadow-none p-4 md:p-6 flex flex-row md:flex-col items-center md:items-stretch justify-between gap-3 h-full transition-colors duration-state-change",
                isSelected
                  ? "border-primary ring-1 ring-primary/20"
                  : "border-outline-variant hover:bg-surface-container-low"
              )}
            >
              <div className="flex flex-col gap-1.5 md:gap-3 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <TimeControlIcon
                      className="size-4 text-primary"
                      aria-hidden="true"
                    />
                    <h2 className="font-label type-label-md uppercase tracking-wider text-on-surface-variant">
                      {TIME_CONTROL_LABELS[timeControl]}
                    </h2>
                  </div>

                  {ratingStats.nationalRank !== null ? (
                    <span className="hidden md:inline-flex font-mono type-mono-sm bg-accent-container text-on-accent-container px-2.5 py-0.5 rounded-[4px] font-semibold tabular-nums">
                      #{ratingStats.nationalRank} National
                    </span>
                  ) : (
                    <span className="hidden md:inline-flex font-mono type-mono-sm bg-surface-container-high text-on-surface-variant px-2.5 py-0.5 rounded-[4px]">
                      Unranked
                    </span>
                  )}
                </div>

                <div className="flex items-baseline gap-2.5 md:gap-3">
                  <span className="font-mono type-mono-lg text-on-surface tabular-nums">
                    {formatRatingNumber(ratingStats.currentRating)}
                  </span>
                  {ratingStats.currentRating !== null ? (
                    <RatingDeltaBadge
                      ratingChange={ratingStats.ratingChangeSevenDays}
                    />
                  ) : null}
                </div>

                <p className="font-body type-body-sm text-on-surface-variant tabular-nums">
                  {formatIntegerCount(ratingStats.totalGamesCount)} games
                  {ratingStats.peakRating !== null
                    ? ` · Peak ${formatRatingNumber(ratingStats.peakRating)}`
                    : ""}
                </p>
              </div>

              {ratingStats.nationalRank !== null ? (
                <span className="md:hidden font-mono type-mono-sm bg-accent-container text-on-accent-container px-2.5 py-1 rounded-[4px] font-semibold shrink-0 tabular-nums">
                  #{ratingStats.nationalRank} National
                </span>
              ) : null}
            </Card>
          </button>
        );
      })}
    </section>
  );
}
