import { cn } from "@/lib/utils";

interface RankBadgeProperties {
  nationalRank: number;
  className?: string;
}

export function RankBadge({ nationalRank, className }: RankBadgeProperties) {
  if (nationalRank === 1) {
    return (
      <span
        className={cn(
          "inline-flex items-center justify-center w-7 h-7 rounded-[4px] bg-accent text-on-accent font-mono type-mono-md font-semibold tabular-nums shrink-0",
          className
        )}
      >
        1
      </span>
    );
  }

  if (nationalRank === 2) {
    return (
      <span
        className={cn(
          "inline-flex items-center justify-center w-7 h-7 rounded-[4px] border border-accent bg-surface-container text-on-surface font-mono type-mono-md font-semibold tabular-nums shrink-0",
          className
        )}
      >
        2
      </span>
    );
  }

  if (nationalRank === 3) {
    return (
      <span
        className={cn(
          "inline-flex items-center justify-center w-7 h-7 rounded-[4px] border border-outline bg-surface-container text-on-surface font-mono type-mono-md font-semibold tabular-nums shrink-0",
          className
        )}
      >
        3
      </span>
    );
  }

  return (
    <span
      className={cn(
        "inline-flex items-center justify-center w-7 h-7 font-mono type-mono-md text-on-surface-variant tabular-nums shrink-0",
        className
      )}
    >
      {nationalRank}
    </span>
  );
}
