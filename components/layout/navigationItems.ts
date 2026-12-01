export interface PrimaryNavigationItem {
  label: string;
  href: string;
}

export const PRIMARY_NAVIGATION_ITEMS: readonly PrimaryNavigationItem[] = [
  { label: "Home", href: "/" },
  { label: "Leaderboard", href: "/leaderboard" },
  { label: "Players", href: "/players" },
  { label: "Tournaments", href: "/tournaments" },
  { label: "About", href: "/about" },
] as const;

export function isNavigationItemActive(
  currentPathname: string,
  itemHref: string
): boolean {
  if (itemHref === "/") {
    return currentPathname === "/";
  }

  return (
    currentPathname === itemHref || currentPathname.startsWith(`${itemHref}/`)
  );
}
