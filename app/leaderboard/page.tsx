import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { PageContainer } from "@/components/layout/PageContainer";
import { SyncStatusBadge } from "@/components/shared/SyncStatusBadge";
import { parseLeaderboardQueryParameters } from "@/lib/validation/leaderboardQuerySchema";
import { getPaginatedLeaderboard } from "@/lib/data/leaderboardQueries";
import { LeaderboardFilterBar } from "@/features/leaderboard/components/LeaderboardFilterBar";
import { LeaderboardDesktopTable } from "@/features/leaderboard/components/LeaderboardDesktopTable";
import { LeaderboardMobileList } from "@/features/leaderboard/components/LeaderboardMobileList";
import { LeaderboardPagination } from "@/features/leaderboard/components/LeaderboardPagination";
import { LeaderboardDataSourceNotice } from "@/features/leaderboard/components/LeaderboardDataSourceNotice";
import { createPageSocialMetadata } from "@/lib/seo/siteMetadata";

export const metadata: Metadata = createPageSocialMetadata({
  title: "National Rankings",
  description:
    "Community-verified Sierra Leone Chess.com Rapid, Blitz, and Bullet national rankings for local and diaspora players.",
  canonicalPath: "/leaderboard",
});

function LeaderboardContentSkeleton() {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Skeleton className="h-10 w-64 rounded-[6px] bg-surface-container-high" />
        <Skeleton className="h-10 w-full md:w-[560px] rounded-[6px] bg-surface-container-high" />
      </div>
      <div className="bg-surface-container border border-outline-variant rounded-[8px] p-5 flex flex-col gap-4">
        {Array.from({ length: 6 }).map((_, index) => (
          <Skeleton
            key={index}
            className="h-12 w-full rounded-[4px] bg-surface-container-high"
          />
        ))}
      </div>
    </div>
  );
}

async function LeaderboardResultsSection({
  searchParams,
}: Pick<PageProps<"/leaderboard">, "searchParams">) {
  const resolvedSearchParams = await searchParams;
  const activeFilters = parseLeaderboardQueryParameters(resolvedSearchParams);
  const leaderboardResult = await getPaginatedLeaderboard(activeFilters);

  return (
    <>
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 md:gap-6 pb-5 md:pb-6 border-b border-outline-variant">
        <div>
          <h1 className="font-headline type-headline-lg-mobile md:type-headline-lg text-on-surface mb-1">
            National Rankings
          </h1>
          <p className="font-body type-body-sm md:type-body-lg text-on-surface-variant">
            See how Sierra Leone&apos;s chess players rank against one another.
          </p>
        </div>
        <SyncStatusBadge
          lastSyncedAt={leaderboardResult.lastSyncedAt}
          className="self-start md:self-auto"
        />
      </div>

      <LeaderboardFilterBar activeFilters={activeFilters} />

      {leaderboardResult.entries.length === 0 ? (
        <div className="bg-surface-container border border-outline-variant rounded-[8px] p-10 text-center flex flex-col items-center gap-3">
          <h2 className="font-headline type-headline-md text-on-surface">
            No matching players found
          </h2>
          <p className="font-body type-body-md text-on-surface-variant max-w-md">
            Try clearing your search or rating range filters, or register your
            Chess.com account to join the Sierra Leone rankings.
          </p>
          <div className="flex items-center gap-3 pt-2">
            <Button
              asChild
              variant="outline"
              className="rounded-[6px] border-outline-variant bg-surface-container text-on-surface"
            >
              <Link href="/leaderboard">Reset Filters</Link>
            </Button>
            <Button
              asChild
              className="rounded-[6px] bg-primary text-on-primary hover:bg-secondary"
            >
              <Link href="/join">Join Community</Link>
            </Button>
          </div>
        </div>
      ) : (
        <>
          <div className="hidden md:block bg-surface-container border border-outline-variant rounded-[8px] overflow-hidden">
            <LeaderboardDesktopTable
              entries={leaderboardResult.entries}
              sortOrder={activeFilters.sortOrder}
            />
            <LeaderboardPagination
              activeFilters={activeFilters}
              totalFilteredCount={leaderboardResult.totalFilteredCount}
              pageNumber={leaderboardResult.pageNumber}
              pageSize={leaderboardResult.pageSize}
              totalPages={leaderboardResult.totalPages}
              visibleCount={leaderboardResult.entries.length}
            />
          </div>

          <div className="md:hidden flex flex-col gap-4">
            <LeaderboardMobileList entries={leaderboardResult.entries} />
            <div className="bg-surface-container border border-outline-variant rounded-[8px] overflow-hidden">
              <LeaderboardPagination
                activeFilters={activeFilters}
                totalFilteredCount={leaderboardResult.totalFilteredCount}
                pageNumber={leaderboardResult.pageNumber}
                pageSize={leaderboardResult.pageSize}
                totalPages={leaderboardResult.totalPages}
                visibleCount={leaderboardResult.entries.length}
              />
            </div>
          </div>
        </>
      )}

      <LeaderboardDataSourceNotice isSampleData={leaderboardResult.isSampleData} />
    </>
  );
}

export default function LeaderboardPage(props: PageProps<"/leaderboard">) {
  return (
    <main className="flex-1 py-6 md:py-10">
      <PageContainer className="flex flex-col gap-5 md:gap-6">
        <Suspense fallback={<LeaderboardContentSkeleton />}>
          <LeaderboardResultsSection searchParams={props.searchParams} />
        </Suspense>
      </PageContainer>
    </main>
  );
}
