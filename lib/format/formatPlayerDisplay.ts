import type { PlayerRegionType } from "@/types/chess";

const integerFormatter = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 0,
});

export function formatRatingNumber(ratingValue: number | null | undefined): string {
  if (ratingValue === null || ratingValue === undefined || Number.isNaN(ratingValue)) {
    return "Unrated";
  }

  return integerFormatter.format(Math.round(ratingValue));
}

export function formatIntegerCount(countValue: number): string {
  return integerFormatter.format(Math.max(0, Math.round(countValue)));
}

export function formatRatingDelta(ratingChange: number | null | undefined): string {
  if (ratingChange === null || ratingChange === undefined || Number.isNaN(ratingChange)) {
    return "0";
  }

  const roundedChange = Math.round(ratingChange);
  if (roundedChange > 0) {
    return `+${roundedChange}`;
  }

  return String(roundedChange);
}

export function formatWinPercentage(winPercentage: number): string {
  if (!Number.isFinite(winPercentage) || winPercentage < 0) {
    return "0.0%";
  }

  return `${winPercentage.toFixed(1)}%`;
}

export function formatPlayerInitials(fullName: string): string {
  const nameSegments = fullName
    .trim()
    .split(/\s+/)
    .filter((segment) => segment.length > 0);

  if (nameSegments.length === 0) {
    return "SL";
  }

  if (nameSegments.length === 1) {
    return nameSegments[0].slice(0, 2).toUpperCase();
  }

  return `${nameSegments[0][0]}${nameSegments[nameSegments.length - 1][0]}`.toUpperCase();
}

export function formatPlayerLocationLabel(
  city: string,
  regionType: PlayerRegionType,
  variant: "compact" | "full" = "compact"
): string {
  const trimmedCity = city.trim();
  if (regionType === "diaspora") {
    return trimmedCity ? `${trimmedCity} · Diaspora` : "Diaspora";
  }

  const countryLabel = variant === "full" ? "Sierra Leone" : "SL";
  return trimmedCity ? `${trimmedCity}, ${countryLabel}` : countryLabel;
}

export function formatChesscomHandle(chesscomDisplayUsername: string): string {
  const trimmedUsername = chesscomDisplayUsername.trim().replace(/^@+/, "");
  return `@${trimmedUsername}`;
}
