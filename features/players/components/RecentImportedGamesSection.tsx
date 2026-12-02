import { ExternalLink } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card } from "@/components/ui/card";
import { formatGameDateLabel } from "@/lib/format/formatDates";
import {
  formatChesscomHandle,
  formatRatingDelta,
  formatRatingNumber,
} from "@/lib/format/formatPlayerDisplay";
import { TIME_CONTROL_LABELS, type ChessGameResult } from "@/types/chess";
import type { ImportedChessGame } from "@/types/player";
import { cn } from "@/lib/utils";

interface RecentImportedGamesSectionProperties {
  recentGames: ImportedChessGame[];
}

function GameResultPill({ gameResult }: { gameResult: ChessGameResult }) {
  const toneClasses: Record<ChessGameResult, string> = {
    win: "bg-success-container text-on-success-container",
    draw: "bg-surface-container-high text-on-surface",
    loss: "bg-error-container text-on-error-container",
  };

  const resultLabel: Record<ChessGameResult, string> = {
    win: "Win",
    draw: "Draw",
    loss: "Loss",
  };

  return (
    <span
      className={cn(
        "inline-flex min-w-[3.25rem] items-center justify-center px-2 py-0.5 rounded-[4px] font-label type-label-sm",
        toneClasses[gameResult]
      )}
    >
      {resultLabel[gameResult]}
    </span>
  );
}

export function RecentImportedGamesSection({
  recentGames,
}: RecentImportedGamesSectionProperties) {
  return (
    <section className="flex flex-col gap-3 md:gap-4">
      <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-x-4 gap-y-0.5">
        <h2 className="font-headline type-headline-sm md:type-headline-md text-on-surface">
          Recent Imported Games
        </h2>
        <span className="font-body type-body-sm text-on-surface-variant">
          Imported from Chess.com
        </span>
      </div>

      {recentGames.length === 0 ? (
        <Card className="bg-surface-container border border-outline-variant ring-0 rounded-[8px] shadow-none p-8 text-center">
          <p className="font-body type-body-sm text-on-surface-variant">
            No rated Rapid, Blitz, or Bullet games have been imported from the
            recent Chess.com archives yet.
          </p>
        </Card>
      ) : (
        <>
          {/* Desktop Table */}
          <div
            tabIndex={0}
            role="region"
            aria-label="Recent imported Chess.com games"
            className="hidden md:block bg-surface-container border border-outline-variant rounded-[8px] overflow-x-auto focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring scroll-mt-24"
          >
            <Table>
              <TableHeader className="bg-surface-container-high border-b border-outline-variant">
                <TableRow className="hover:bg-transparent">
                  <TableHead
                    scope="col"
                    className="py-3 px-5 text-on-surface-variant font-label type-label-sm uppercase tracking-wider"
                  >
                    Opponent
                  </TableHead>
                  <TableHead
                    scope="col"
                    className="py-3 px-5 text-on-surface-variant font-label type-label-sm uppercase tracking-wider"
                  >
                    Result
                  </TableHead>
                  <TableHead
                    scope="col"
                    className="py-3 px-5 text-on-surface-variant font-label type-label-sm uppercase tracking-wider"
                  >
                    Time Control
                  </TableHead>
                  <TableHead
                    scope="col"
                    className="py-3 px-5 text-on-surface-variant font-label type-label-sm uppercase tracking-wider"
                  >
                    Date
                  </TableHead>
                  <TableHead
                    scope="col"
                    className="py-3 px-5 text-right text-on-surface-variant font-label type-label-sm uppercase tracking-wider"
                  >
                    Rating Change
                  </TableHead>
                  <TableHead
                    scope="col"
                    className="py-3 px-5 text-right text-on-surface-variant font-label type-label-sm uppercase tracking-wider"
                  >
                    Game
                  </TableHead>
                </TableRow>
              </TableHeader>

              <TableBody className="divide-y divide-outline-variant">
                {recentGames.map((gameRecord) => (
                  <TableRow
                    key={gameRecord.gameId}
                    className="hover:bg-surface-container-low transition-colors duration-state-change border-outline-variant"
                  >
                    <TableCell className="py-3.5 px-5">
                      <span className="font-mono type-mono-md text-on-surface">
                        {formatChesscomHandle(gameRecord.opponentUsername)}
                        {gameRecord.opponentRating !== null ? (
                          <span className="text-on-surface-variant">
                            {` (${formatRatingNumber(gameRecord.opponentRating)})`}
                          </span>
                        ) : null}
                      </span>
                    </TableCell>
                    <TableCell className="py-3.5 px-5">
                      <GameResultPill gameResult={gameRecord.gameResult} />
                    </TableCell>
                    <TableCell className="py-3.5 px-5">
                      <span className="font-body type-body-sm text-on-surface-variant">
                        {TIME_CONTROL_LABELS[gameRecord.timeControl]} (
                        {gameRecord.timeClassDetail})
                      </span>
                    </TableCell>
                    <TableCell className="py-3.5 px-5">
                      <span className="font-mono type-mono-sm text-on-surface-variant">
                        {formatGameDateLabel(gameRecord.playedAt)}
                      </span>
                    </TableCell>
                    <TableCell className="py-3.5 px-5 text-right">
                      <span
                        className={cn(
                          "font-mono type-mono-md tabular-nums",
                          (gameRecord.ratingDelta ?? 0) > 0
                            ? "text-success"
                            : (gameRecord.ratingDelta ?? 0) < 0
                              ? "text-error"
                              : "text-on-surface-variant"
                        )}
                      >
                        {gameRecord.ratingDelta !== null
                          ? formatRatingDelta(gameRecord.ratingDelta)
                          : "—"}
                      </span>
                    </TableCell>
                    <TableCell className="py-3.5 px-5 text-right">
                      <a
                        href={gameRecord.chesscomGameUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-[4px] font-label type-label-md text-primary hover:text-secondary hover:underline underline-offset-4 transition-colors duration-state-change focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                      >
                        <span>View on Chess.com</span>
                        <span className="sr-only">
                          {` — game against ${formatChesscomHandle(gameRecord.opponentUsername)} (opens in a new tab)`}
                        </span>
                        <ExternalLink className="size-3.5" aria-hidden="true" />
                      </a>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {/* Mobile Game Cards */}
          <div className="flex flex-col gap-3 md:hidden">
            {recentGames.map((gameRecord) => (
              <div
                key={gameRecord.gameId}
                className="bg-surface-container border border-outline-variant rounded-[8px] p-3.5 flex items-center justify-between gap-3"
              >
                <div className="min-w-0 flex flex-col gap-0.5">
                  <div className="flex items-baseline gap-1 min-w-0">
                    <span className="font-mono type-mono-sm font-semibold text-on-surface truncate">
                      {formatChesscomHandle(gameRecord.opponentUsername)}
                    </span>
                    {gameRecord.opponentRating !== null ? (
                      <span className="font-mono type-mono-sm text-on-surface-variant shrink-0">
                        ({formatRatingNumber(gameRecord.opponentRating)})
                      </span>
                    ) : null}
                  </div>
                  <span className="font-body type-body-sm text-on-surface-variant">
                    {TIME_CONTROL_LABELS[gameRecord.timeControl]} ·{" "}
                    {formatGameDateLabel(gameRecord.playedAt)}
                  </span>
                </div>

                <div className="text-right shrink-0 flex flex-col items-end gap-1">
                  <div className="flex items-center gap-1.5">
                    <GameResultPill gameResult={gameRecord.gameResult} />
                    {gameRecord.ratingDelta !== null ? (
                      <span
                        className={cn(
                          "font-mono type-mono-sm tabular-nums",
                          gameRecord.ratingDelta > 0
                            ? "text-success"
                            : gameRecord.ratingDelta < 0
                              ? "text-error"
                              : "text-on-surface-variant"
                        )}
                      >
                        {formatRatingDelta(gameRecord.ratingDelta)}
                      </span>
                    ) : null}
                  </div>
                  <a
                    href={gameRecord.chesscomGameUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="-my-1.5 -mr-1.5 inline-flex items-center gap-1 rounded-[4px] px-1.5 py-1.5 font-label type-label-sm text-primary hover:text-secondary hover:underline underline-offset-4 transition-colors duration-state-change focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  >
                    <span>View game</span>
                    <span className="sr-only">
                      {` against ${formatChesscomHandle(gameRecord.opponentUsername)} on Chess.com (opens in a new tab)`}
                    </span>
                    <ExternalLink className="size-3.5" aria-hidden="true" />
                  </a>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
