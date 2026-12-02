import { Card } from "@/components/ui/card";
import {
  formatIntegerCount,
  formatRatingNumber,
  formatWinPercentage,
} from "@/lib/format/formatPlayerDisplay";
import { TIME_CONTROL_LABELS } from "@/types/chess";
import type { PlayerPerformanceSummary } from "@/types/player";
import { cn } from "@/lib/utils";

interface PerformanceSummaryCardProperties {
  summary: PlayerPerformanceSummary;
}

export function PerformanceSummaryCard({
  summary,
}: PerformanceSummaryCardProperties) {
  const hasTrackedGames = summary.totalGamesTracked > 0;
  const hasHighestRecordedRating =
    summary.highestRecordedRating !== null &&
    summary.highestRecordedTimeControl !== null;
  const highestRatingDisplay =
    summary.highestRecordedRating !== null && summary.highestRecordedTimeControl
      ? `${formatRatingNumber(summary.highestRecordedRating)} (${TIME_CONTROL_LABELS[summary.highestRecordedTimeControl]})`
      : "Unrated";

  return (
    <Card className="lg:col-span-4 bg-surface-container border border-outline-variant ring-0 rounded-[8px] shadow-none p-5 md:p-6 flex flex-col gap-3 md:gap-4">
      <h2 className="font-headline type-headline-sm md:type-headline-md text-on-surface">
        Performance Summary
      </h2>

      <dl className="divide-y divide-outline-variant">
        <div className="py-2.5 first:pt-0 flex items-center justify-between gap-4">
          <dt className="font-body type-body-sm text-on-surface-variant">
            Total games tracked
          </dt>
          <dd className="font-mono type-mono-md font-semibold text-on-surface tabular-nums">
            {formatIntegerCount(summary.totalGamesTracked)}
          </dd>
        </div>

        <div className="py-2.5 flex items-center justify-between gap-4">
          <dt className="font-body type-body-sm text-on-surface-variant">
            Record (W / D / L)
          </dt>
          <dd className="font-mono type-mono-md text-on-surface tabular-nums">
            {formatIntegerCount(summary.totalWins)} /{" "}
            {formatIntegerCount(summary.totalDraws)} /{" "}
            {formatIntegerCount(summary.totalLosses)}
          </dd>
        </div>

        <div className="py-2.5 flex items-center justify-between gap-4">
          <dt className="font-body type-body-sm text-on-surface-variant">
            Win percentage
          </dt>
          <dd
            className={cn(
              "font-mono type-mono-md tabular-nums",
              !hasTrackedGames
                ? "text-on-surface-variant"
                : summary.totalWins >= summary.totalLosses
                  ? "font-semibold text-success"
                  : "font-semibold text-on-surface"
            )}
          >
            {hasTrackedGames
              ? formatWinPercentage(summary.overallWinPercentage)
              : "—"}
          </dd>
        </div>

        <div className="py-2.5 flex items-center justify-between gap-4">
          <dt className="font-body type-body-sm text-on-surface-variant">
            Current winning streak
          </dt>
          <dd
            className={cn(
              "font-mono type-mono-md tabular-nums",
              summary.currentWinStreak > 0
                ? "font-semibold text-primary"
                : "text-on-surface-variant"
            )}
          >
            {summary.currentWinStreak}{" "}
            {summary.currentWinStreak === 1 ? "game" : "games"}
          </dd>
        </div>

        <div className="py-2.5 last:pb-0 flex items-center justify-between gap-4">
          <dt className="font-body type-body-sm text-on-surface-variant">
            Highest recorded rating
          </dt>
          <dd
            className={cn(
              "font-mono type-mono-md tabular-nums whitespace-nowrap shrink-0",
              hasHighestRecordedRating
                ? "font-semibold text-primary"
                : "text-on-surface-variant"
            )}
          >
            {highestRatingDisplay}
          </dd>
        </div>
      </dl>
    </Card>
  );
}
