import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Card } from "@/components/ui/card";
import { PageContainer } from "@/components/layout/PageContainer";
import { PlayerAvatar } from "@/components/shared/PlayerAvatar";
import {
  formatChesscomHandle,
  formatPlayerLocationLabel,
  formatRatingNumber,
} from "@/lib/format/formatPlayerDisplay";
import type { LeaderboardEntry } from "@/types/leaderboard";

interface NotablePlayersGridProperties {
  notablePlayers: LeaderboardEntry[];
}

export function NotablePlayersGrid({
  notablePlayers,
}: NotablePlayersGridProperties) {
  if (notablePlayers.length === 0) {
    return null;
  }

  return (
    <section className="pb-12 md:pb-14">
      <PageContainer>
        <div className="flex items-end justify-between mb-5 md:mb-6">
          <div>
            <h2 className="font-headline type-headline-md text-on-surface mb-1">
              Notable Community Players
            </h2>
            <p className="font-body type-body-sm md:type-body-md text-on-surface-variant">
              Verified members representing Sierra Leone locally and across the
              diaspora.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 md:gap-6 items-stretch">
          {notablePlayers.map((playerEntry) => (
            <Card
              key={playerEntry.playerId}
              className="bg-surface-container border border-outline-variant rounded-[8px] shadow-none p-6 flex flex-col justify-between gap-5 h-full"
            >
              <div className="flex items-center gap-4">
                <PlayerAvatar
                  fullName={playerEntry.fullName}
                  avatarUrl={playerEntry.avatarUrl}
                  size="lg"
                />
                <div className="min-w-0">
                  <h3 className="font-headline type-headline-sm text-on-surface truncate">
                    {playerEntry.fullName}
                  </h3>
                  <p className="font-mono type-mono-sm text-on-surface-variant truncate">
                    {formatChesscomHandle(playerEntry.chesscomDisplayUsername)}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 border-t border-outline-variant pt-4">
                <div>
                  <span className="font-label type-label-sm text-on-surface-variant block">
                    Rapid Rating
                  </span>
                  <span className="font-mono type-mono-lg text-on-surface tabular-nums">
                    {formatRatingNumber(playerEntry.currentRating)}
                  </span>
                </div>
                <div>
                  <span className="font-label type-label-sm text-on-surface-variant block">
                    National Rank
                  </span>
                  {playerEntry.nationalRank === 1 ? (
                    <span className="font-mono type-mono-lg text-on-accent-container bg-accent-container px-2 py-0.5 rounded-[4px] inline-block tabular-nums">
                      #1
                    </span>
                  ) : (
                    <span className="font-mono type-mono-lg text-primary tabular-nums">
                      #{playerEntry.nationalRank}
                    </span>
                  )}
                </div>
              </div>

              <div className="pt-1 flex items-center justify-between gap-3">
                <span className="font-body type-body-sm text-on-surface-variant">
                  {formatPlayerLocationLabel(
                    playerEntry.city,
                    playerEntry.regionType,
                    "compact"
                  )}
                </span>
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
      </PageContainer>
    </section>
  );
}
