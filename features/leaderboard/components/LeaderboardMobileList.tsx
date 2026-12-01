import Link from "next/link";
import { PlayerAvatar } from "@/components/shared/PlayerAvatar";
import { RankBadge } from "@/components/shared/RankBadge";
import { RatingDeltaBadge } from "@/components/shared/RatingDeltaBadge";
import {
  formatChesscomHandle,
  formatIntegerCount,
  formatRatingNumber,
  formatWinPercentage,
} from "@/lib/format/formatPlayerDisplay";
import type { LeaderboardEntry } from "@/types/leaderboard";
import { cn } from "@/lib/utils";

interface LeaderboardMobileListProperties {
  entries: LeaderboardEntry[];
}

export function LeaderboardMobileList({
  entries,
}: LeaderboardMobileListProperties) {
  return (
    <div className="flex flex-col gap-3 md:hidden">
      {entries.map((entry) => (
        <Link
          key={entry.playerId}
          href={`/players/${entry.chesscomUsername}`}
          className={cn(
            "border border-outline-variant rounded-[8px] p-4 flex flex-col gap-3 transition-colors duration-state-change",
            entry.nationalRank === 1
              ? "bg-accent-container/25"
              : "bg-surface-container"
          )}
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <RankBadge nationalRank={entry.nationalRank} />
              <PlayerAvatar
                fullName={entry.fullName}
                avatarUrl={entry.avatarUrl}
                size="md"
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

            <div className="text-right shrink-0 flex flex-col items-end gap-1">
              <span className="font-mono type-mono-md font-semibold text-on-surface tabular-nums">
                {formatRatingNumber(entry.currentRating)}
              </span>
              <RatingDeltaBadge ratingChange={entry.ratingChangeSevenDays} />
            </div>
          </div>

          <div className="flex items-center justify-between pt-2.5 border-t border-outline-variant text-on-surface-variant font-body type-body-sm">
            <span className="tabular-nums">
              {formatIntegerCount(entry.totalGamesCount)} games ·{" "}
              {formatWinPercentage(entry.winPercentage)} win
            </span>
            <span className="font-label type-label-sm text-primary">
              View profile →
            </span>
          </div>
        </Link>
      ))}
    </div>
  );
}
