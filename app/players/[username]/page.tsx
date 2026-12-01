import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Skeleton } from "@/components/ui/skeleton";
import { PageContainer } from "@/components/layout/PageContainer";
import { getPlayerProfileByUsername } from "@/lib/data/playerProfileQueries";
import { PlayerProfileHeaderCard } from "@/features/players/components/PlayerProfileHeaderCard";
import { PlayerProfileAnalyticsSection } from "@/features/players/components/PlayerProfileAnalyticsSection";
import { RecentImportedGamesSection } from "@/features/players/components/RecentImportedGamesSection";

function PlayerProfileSkeleton() {
  return (
    <div className="flex flex-col gap-6">
      <Skeleton className="h-5 w-48 bg-surface-container-high" />
      <Skeleton className="h-36 w-full rounded-[8px] bg-surface-container-high" />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Skeleton className="h-36 rounded-[8px] bg-surface-container-high" />
        <Skeleton className="h-36 rounded-[8px] bg-surface-container-high" />
        <Skeleton className="h-36 rounded-[8px] bg-surface-container-high" />
      </div>
      <Skeleton className="h-64 w-full rounded-[8px] bg-surface-container-high" />
    </div>
  );
}

async function PlayerProfileContent({
  params,
}: Pick<PageProps<"/players/[username]">, "params">) {
  const { username } = await params;
  const profileData = await getPlayerProfileByUsername(
    decodeURIComponent(username)
  );

  if (!profileData) {
    notFound();
  }

  return (
    <>
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink asChild>
              <Link
                href="/leaderboard"
                className="font-label type-label-md text-on-surface-variant hover:text-primary"
              >
                National Rankings
              </Link>
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage className="font-label type-label-md text-on-surface">
              {profileData.player.fullName}
            </BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      <PlayerProfileHeaderCard player={profileData.player} />

      <PlayerProfileAnalyticsSection
        ratingsByTimeControl={profileData.ratingsByTimeControl}
        ratingHistoryByTimeControl={profileData.ratingHistoryByTimeControl}
        performanceSummary={profileData.performanceSummary}
      />

      <RecentImportedGamesSection recentGames={profileData.recentGames} />
    </>
  );
}

export default function PlayerProfilePage(
  props: PageProps<"/players/[username]">
) {
  return (
    <main className="flex-1 py-6 md:py-10">
      <PageContainer className="flex flex-col gap-6 md:gap-8">
        <Suspense fallback={<PlayerProfileSkeleton />}>
          <PlayerProfileContent params={props.params} />
        </Suspense>
      </PageContainer>
    </main>
  );
}
