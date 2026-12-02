import { BadgeCheck, ExternalLink } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PlayerAvatar } from "@/components/shared/PlayerAvatar";
import {
  formatChesscomHandle,
  formatPlayerLocationLabel,
} from "@/lib/format/formatPlayerDisplay";
import {
  formatJoinedMonthYear,
  formatLastSyncedGmtLabel,
} from "@/lib/format/formatDates";
import type { PlayerIdentity } from "@/types/player";

interface PlayerProfileHeaderCardProperties {
  player: PlayerIdentity;
}

export function PlayerProfileHeaderCard({
  player,
}: PlayerProfileHeaderCardProperties) {
  return (
    <Card className="bg-surface-container border border-outline-variant ring-0 rounded-[8px] shadow-none p-5 md:p-8 flex flex-col md:flex-row md:items-center justify-between gap-5 md:gap-8">
      <div className="flex flex-col sm:flex-row sm:items-center gap-4 md:gap-6 min-w-0">
        <PlayerAvatar
          fullName={player.fullName}
          avatarUrl={player.avatarUrl}
          size="xl"
          highlightedBorder
        />

        <div className="flex flex-col gap-2 min-w-0">
          <div className="flex flex-wrap items-center gap-2.5 md:gap-3">
            <h1 className="font-headline type-headline-lg-mobile md:type-headline-lg text-on-surface leading-tight">
              {player.fullName}
            </h1>
            <Badge
              variant="secondary"
              className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-[4px] bg-primary-container text-on-primary-container border-0 font-label type-label-sm h-auto"
            >
              <BadgeCheck className="size-3.5" aria-hidden="true" />
              <span>Verified Chess.com</span>
            </Badge>
          </div>

          <div className="flex flex-col lg:flex-row lg:flex-wrap lg:items-center gap-x-3 gap-y-1 text-on-surface-variant">
            <span className="font-mono type-mono-md text-on-surface">
              {formatChesscomHandle(player.chesscomDisplayUsername)}
            </span>
            <span aria-hidden="true" className="hidden lg:inline text-outline">
              ·
            </span>
            <span className="font-label type-label-md text-primary">
              Sierra Leone Chess Community Member
            </span>
            <span aria-hidden="true" className="hidden lg:inline text-outline">
              ·
            </span>
            <span className="flex flex-wrap items-center gap-x-3 gap-y-1 font-body type-body-sm">
              <span>
                {formatPlayerLocationLabel(
                  player.city,
                  player.regionType,
                  "full"
                )}
              </span>
              <span aria-hidden="true" className="text-outline">
                ·
              </span>
              <span>
                {formatJoinedMonthYear(
                  player.chesscomJoinedAt ?? player.createdAt
                )}
              </span>
            </span>
          </div>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row md:flex-col items-stretch sm:items-center md:items-end justify-between gap-2 shrink-0">
        <Button
          asChild
          variant="outline"
          className="h-10 px-4 rounded-[6px] border-outline-variant bg-surface-container text-primary hover:bg-surface-container-high hover:text-primary font-label type-label-md shadow-none"
        >
          <a
            href={player.chesscomProfileUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            <ExternalLink className="size-4" aria-hidden="true" />
            <span>View on Chess.com</span>
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
        </Button>
        <span className="font-mono type-mono-sm text-on-surface-variant text-center md:text-right">
          {formatLastSyncedGmtLabel(player.lastSyncedAt)}
        </span>
      </div>
    </Card>
  );
}
