export interface FooterNavigationItem {
  label: string;
  href: string;
}

export interface FooterUtilityItem {
  label: string;
  href: string;
  isExternal?: boolean;
}

export const BASE_FOOTER_COPYRIGHT_YEAR = 2026;

export const FOOTER_PRIMARY_ITEMS: readonly FooterNavigationItem[] = [
  { label: "Home", href: "/" },
  { label: "Leaderboard", href: "/leaderboard" },
  { label: "Players", href: "/players" },
  { label: "About", href: "/about" },
  { label: "Tournaments", href: "/tournaments" },
  { label: "Community Guidelines", href: "/about#guidelines" },
] as const;

export const FOOTER_UTILITY_ITEMS: readonly FooterUtilityItem[] = [
  { label: "Rapid", href: "/leaderboard?timeControl=rapid" },
  { label: "Blitz", href: "/leaderboard?timeControl=blitz" },
  { label: "Bullet", href: "/leaderboard?timeControl=bullet" },
  { label: "My Account", href: "/account" },
  { label: "Chess.com", href: "https://www.chess.com", isExternal: true },
] as const;

export function resolveFooterCopyrightYear(
  latestSyncTimestamp: string | null | undefined
): number {
  if (!latestSyncTimestamp) {
    return BASE_FOOTER_COPYRIGHT_YEAR;
  }

  const parsedSyncDate = new Date(latestSyncTimestamp);
  if (Number.isNaN(parsedSyncDate.getTime())) {
    return BASE_FOOTER_COPYRIGHT_YEAR;
  }

  return Math.max(BASE_FOOTER_COPYRIGHT_YEAR, parsedSyncDate.getUTCFullYear());
}
