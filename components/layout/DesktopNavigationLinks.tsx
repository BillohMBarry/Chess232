"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  isNavigationItemActive,
  PRIMARY_NAVIGATION_ITEMS,
} from "@/components/layout/navigationItems";

export function DesktopNavigationLinks() {
  const currentPathname = usePathname();

  return (
    <nav aria-label="Primary navigation" className="site-header-nav">
      <ul className="site-header-nav-list">
        {PRIMARY_NAVIGATION_ITEMS.map((navigationItem) => {
          const isActiveLink = isNavigationItemActive(
            currentPathname,
            navigationItem.href
          );

          return (
            <li key={navigationItem.href}>
              <Link
                href={navigationItem.href}
                aria-current={isActiveLink ? "page" : undefined}
                className="site-header-nav-link"
              >
                {navigationItem.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
