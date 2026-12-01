import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";
import { formatRatingDelta } from "@/lib/format/formatPlayerDisplay";
import { cn } from "@/lib/utils";

interface RatingDeltaBadgeProperties {
  ratingChange: number | null | undefined;
  showIcon?: boolean;
  className?: string;
}

export function RatingDeltaBadge({
  ratingChange,
  showIcon = false,
  className,
}: RatingDeltaBadgeProperties) {
  const numericChange = ratingChange ?? 0;
  const formattedDeltaText = formatRatingDelta(numericChange);

  const badgeToneClass =
    numericChange > 0
      ? "bg-success-container text-on-success-container"
      : numericChange < 0
        ? "bg-error-container text-on-error-container"
        : "bg-surface-container-high text-on-surface-variant";

  return (
    <span
      className={cn(
        "inline-flex items-center gap-0.5 px-2 py-0.5 rounded-[4px] font-mono type-mono-sm tabular-nums",
        badgeToneClass,
        className
      )}
    >
      {showIcon && numericChange > 0 ? (
        <ArrowUpRight className="size-3" aria-hidden="true" />
      ) : null}
      {showIcon && numericChange < 0 ? (
        <ArrowDownRight className="size-3" aria-hidden="true" />
      ) : null}
      {showIcon && numericChange === 0 ? (
        <Minus className="size-3" aria-hidden="true" />
      ) : null}
      <span>{formattedDeltaText}</span>
    </span>
  );
}
