import { Suspense } from "react";
import Link from "next/link";
import { Menu, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ChessKnightMark } from "@/components/shared/ChessKnightMark";
import { PageContainer } from "@/components/layout/PageContainer";
import { PRIMARY_NAVIGATION_ITEMS } from "@/components/layout/navigationItems";
import { DesktopNavigationLinks } from "@/components/layout/DesktopNavigationLinks";
import { HeaderAuthControls } from "@/components/layout/HeaderAuthControls";
import { MobileNavigationSheet } from "@/components/layout/MobileNavigationSheet";
import "./SiteHeader.css";

function StaticDesktopNavigationFallback() {
  return (
    <nav aria-label="Primary navigation" className="site-header-nav">
      <ul className="site-header-nav-list">
        {PRIMARY_NAVIGATION_ITEMS.map((navigationItem) => (
          <li key={navigationItem.href}>
            <Link href={navigationItem.href} className="site-header-nav-link">
              {navigationItem.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function MobileNavigationFallbackButton() {
  return (
    <Button
      type="button"
      variant="outline"
      size="icon-lg"
      aria-label="Open navigation menu"
      disabled
      className="lg:hidden rounded-[8px] border-outline-variant bg-surface-container-low text-on-surface"
    >
      <Menu className="size-5" aria-hidden="true" />
    </Button>
  );
}

function HeaderAuthFallback() {
  return (
    <div className="flex items-center gap-2 lg:gap-2.5">
      <Skeleton className="hidden lg:block h-9 w-16 rounded-[8px] bg-surface-container-high" />
      <Skeleton className="h-9 w-16 sm:w-32 lg:w-36 rounded-[8px] bg-surface-container-high" />
    </div>
  );
}

export function SiteHeader() {
  return (
    <header className="site-header-shell">
      <PageContainer>
        <div className="site-header-bar">
          <Link href="/" className="site-header-brand">
            <ChessKnightMark size="md" />
            <span className="site-header-brand-wordmark">Chess232</span>
          </Link>

          <Suspense fallback={<StaticDesktopNavigationFallback />}>
            <DesktopNavigationLinks />
          </Suspense>

          <div className="site-header-actions">
            <Button
              asChild
              variant="outline"
              size="icon-lg"
              aria-label="Search Sierra Leone players"
              className="rounded-[8px] border-outline-variant bg-surface-container-low text-on-surface hover:bg-surface-container-high"
            >
              <Link href="/leaderboard">
                <Search className="size-4" aria-hidden="true" />
              </Link>
            </Button>

            <Suspense fallback={<HeaderAuthFallback />}>
              <HeaderAuthControls />
            </Suspense>

            <Suspense fallback={<MobileNavigationFallbackButton />}>
              <MobileNavigationSheet />
            </Suspense>
          </div>
        </div>
      </PageContainer>
    </header>
  );
}
