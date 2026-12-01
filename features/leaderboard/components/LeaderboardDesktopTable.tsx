import Link from "next/link";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { PlayerAvatar } from "@/components/shared/PlayerAvatar";
import { RankBadge } from "@/components/shared/RankBadge";
import { RatingDeltaBadge } from "@/components/shared/RatingDeltaBadge";
import {
  formatChesscomHandle,
  formatIntegerCount,
  formatPlayerLocationLabel,
  formatRatingNumber,
  formatWinPercentage,
} from "@/lib/format/formatPlayerDisplay";
import type { LeaderboardEntry, LeaderboardSortOption } from "@/types/leaderboard";
import { cn } from "@/lib/utils";

interface LeaderboardDesktopTableProperties {
  entries: LeaderboardEntry[];
  sortOrder: LeaderboardSortOption;
}

export function LeaderboardDesktopTable({
  entries,
  sortOrder,
}: LeaderboardDesktopTableProperties) {
  return (
    <div
      tabIndex={0}
      role="region"
      aria-label="Sierra Leone national chess rankings table"
      className="hidden md:block overflow-x-auto focus-visible:outline-2 focus-visible:outline-ring"
    >
      <Table>
        <TableHeader className="bg-surface-container-high border-b border-outline-variant">
          <TableRow className="hover:bg-transparent">
            <TableHead
              scope="col"
              className="py-3.5 px-4 w-16 text-on-surface-variant font-label type-label-sm uppercase tracking-wider"
            >
              Pos
            </TableHead>
            <TableHead
              scope="col"
              className="py-3.5 px-4 text-on-surface-variant font-label type-label-sm uppercase tracking-wider"
            >
              Player
            </TableHead>
            <TableHead
              scope="col"
              className="py-3.5 px-4 text-on-surface-variant font-label type-label-sm uppercase tracking-wider"
            >
              Chess.com Username
            </TableHead>
            <TableHead
              scope="col"
              aria-sort={sortOrder === "rating-asc" ? "ascending" : "descending"}
              className="py-3.5 px-4 text-primary text-right font-label type-label-sm uppercase tracking-wider"
            >
              Rating
            </TableHead>
            <TableHead
              scope="col"
              className="py-3.5 px-4 text-on-surface-variant text-right font-label type-label-sm uppercase tracking-wider"
            >
              Change
            </TableHead>
            <TableHead
              scope="col"
              className="py-3.5 px-4 text-on-surface-variant text-right font-label type-label-sm uppercase tracking-wider"
            >
              Games
            </TableHead>
            <TableHead
              scope="col"
              className="py-3.5 px-4 text-on-surface-variant text-right font-label type-label-sm uppercase tracking-wider"
            >
              Win Rate
            </TableHead>
            <TableHead
              scope="col"
              className="py-3.5 px-4 text-on-surface-variant text-right font-label type-label-sm uppercase tracking-wider"
            >
              Action
            </TableHead>
          </TableRow>
        </TableHeader>

        <TableBody className="divide-y divide-outline-variant">
          {entries.map((entry) => (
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
              <TableCell className="py-3.5 px-4">
                <RankBadge nationalRank={entry.nationalRank} />
              </TableCell>
              <TableCell className="py-3.5 px-4">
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
                        "full"
                      )}
                    </span>
                  </div>
                </div>
              </TableCell>
              <TableCell className="py-3.5 px-4">
                <span className="font-mono type-mono-md text-on-surface-variant">
                  {formatChesscomHandle(entry.chesscomDisplayUsername)}
                </span>
              </TableCell>
              <TableCell className="py-3.5 px-4 text-right">
                <span className="font-mono type-mono-md font-semibold text-on-surface tabular-nums">
                  {formatRatingNumber(entry.currentRating)}
                </span>
              </TableCell>
              <TableCell className="py-3.5 px-4 text-right">
                <RatingDeltaBadge ratingChange={entry.ratingChangeSevenDays} />
              </TableCell>
              <TableCell className="py-3.5 px-4 text-right">
                <span className="font-mono type-mono-md text-on-surface-variant tabular-nums">
                  {formatIntegerCount(entry.totalGamesCount)}
                </span>
              </TableCell>
              <TableCell className="py-3.5 px-4 text-right">
                <span className="font-mono type-mono-md text-on-surface tabular-nums">
                  {formatWinPercentage(entry.winPercentage)}
                </span>
              </TableCell>
              <TableCell className="py-3.5 px-4 text-right">
                <Link
                  href={`/players/${entry.chesscomUsername}`}
                  className="font-label type-label-md text-primary hover:text-secondary transition-colors duration-state-change"
                >
                  View profile
                </Link>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
