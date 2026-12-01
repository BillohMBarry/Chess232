"use client";

import { useState } from "react";
import { PlayerRatingCardsGrid } from "@/features/players/components/PlayerRatingCardsGrid";
import { RatingProgressionChart } from "@/features/players/components/RatingProgressionChart";
import { PerformanceSummaryCard } from "@/features/players/components/PerformanceSummaryCard";
import type { ChessTimeControl } from "@/types/chess";
import type {
  PlayerPerformanceSummary,
  PlayerTimeControlRating,
  RatingHistoryPoint,
} from "@/types/player";

interface PlayerProfileAnalyticsSectionProperties {
  ratingsByTimeControl: Record<ChessTimeControl, PlayerTimeControlRating>;
  ratingHistoryByTimeControl: Record<ChessTimeControl, RatingHistoryPoint[]>;
  performanceSummary: PlayerPerformanceSummary;
}

export function PlayerProfileAnalyticsSection({
  ratingsByTimeControl,
  ratingHistoryByTimeControl,
  performanceSummary,
}: PlayerProfileAnalyticsSectionProperties) {
  const [selectedTimeControl, setSelectedTimeControl] =
    useState<ChessTimeControl>("rapid");

  return (
    <>
      <PlayerRatingCardsGrid
        ratingsByTimeControl={ratingsByTimeControl}
        selectedTimeControl={selectedTimeControl}
        onSelectTimeControl={setSelectedTimeControl}
      />

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 md:gap-6 items-stretch">
        <RatingProgressionChart
          timeControl={selectedTimeControl}
          historyPoints={ratingHistoryByTimeControl[selectedTimeControl]}
        />
        <PerformanceSummaryCard summary={performanceSummary} />
      </section>
    </>
  );
}
