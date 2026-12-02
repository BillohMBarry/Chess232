import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Info } from "lucide-react";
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
import { formatChesscomHandle } from "@/lib/format/formatPlayerDisplay";
import { PlayerProfileHeaderCard } from "@/features/players/components/PlayerProfileHeaderCard";
import { PlayerProfileAnalyticsSection } from "@/features/players/components/PlayerProfileAnalyticsSection";
import { RecentImportedGamesSection } from "@/features/players/components/RecentImportedGamesSection";
import {
  createPageSocialMetadata,
  NO_INDEX_ROBOTS_METADATA,
} from "@/lib/seo/siteMetadata";
import type { PlayerProfileData } from "@/types/player";

function buildPlayerShareDescription(profileData: PlayerProfileData): string {
  const { fullName } = profileData.player;
  const rapidRating = profileData.ratingsByTimeControl.rapid;
  const blitzRating = profileData.ratingsByTimeControl.blitz;

  const ratingSummarySegments: string[] = [];
  if (rapidRating.currentRating !== null) {
    const rapidRankText =
      rapidRating.nationalRank !== null
        ? ` (#${rapidRating.nationalRank} Sierra Leone)`
        : "";
    ratingSummarySegments.push(
      `Rapid ${Math.round(rapidRating.currentRating)}${rapidRankText}`
    );
  }
  if (blitzRating.currentRating !== null) {
    ratingSummarySegments.push(`Blitz ${Math.round(blitzRating.currentRating)}`);
  }

  if (ratingSummarySegments.length > 0) {
    return `${fullName} on Chess232 — ${ratingSummarySegments.join(" • ")}. View Chess.com rating progression, national rankings, and recent games.`;
  }

  return `${fullName}'s Chess.com Rapid, Blitz, and Bullet ratings, Sierra Leone national rankings, rating progression, and recent games on Chess232.`;
}

export async function generateMetadata({
  params,
}: PageProps<"/players/[username]">): Promise<Metadata> {
  const { username } = await params;
  const profileData = await getPlayerProfileByUsername(
    decodeURIComponent(username)
  );

  if (!profileData) {
    return {
      title: "Player Not Found",
      robots: NO_INDEX_ROBOTS_METADATA,
    };
  }

  const { fullName, chesscomDisplayUsername, chesscomUsername } =
    profileData.player;
  const chesscomHandle = formatChesscomHandle(chesscomDisplayUsername);

  return createPageSocialMetadata({
    title: `${fullName} (${chesscomHandle})`,
    description: buildPlayerShareDescription(profileData),
    canonicalPath: `/players/${encodeURIComponent(chesscomUsername)}`,
    openGraphType: "profile",
  });
}

function PlayerProfileSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      className="flex flex-col gap-6 md:gap-8"
    >
      <span className="sr-only">Loading player profile…</span>

      <Skeleton className="h-[18px] w-44 rounded-[4px] bg-surface-container-high" />

      <div className="bg-surface-container border border-outline-variant rounded-[8px] p-5 md:p-8 flex flex-col md:flex-row md:items-center justify-between gap-5 md:gap-8">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4 md:gap-6">
          <Skeleton className="size-16 md:size-24 rounded-full bg-surface-container-high" />
          <div className="flex flex-col gap-3">
            <Skeleton className="h-8 md:h-10 w-56 md:w-72 rounded-[4px] bg-surface-container-high" />
            <Skeleton className="h-4 w-64 md:w-96 rounded-[4px] bg-surface-container-high" />
          </div>
        </div>
        <Skeleton className="h-10 w-full sm:w-44 rounded-[6px] bg-surface-container-high" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 md:gap-6">
        <Skeleton className="h-24 md:h-36 rounded-[8px] bg-surface-container-high" />
        <Skeleton className="h-24 md:h-36 rounded-[8px] bg-surface-container-high" />
        <Skeleton className="h-24 md:h-36 rounded-[8px] bg-surface-container-high" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 md:gap-6">
        <Skeleton className="lg:col-span-8 h-72 md:h-80 rounded-[8px] bg-surface-container-high" />
        <Skeleton className="lg:col-span-4 h-64 md:h-80 rounded-[8px] bg-surface-container-high" />
      </div>

      <div className="flex flex-col gap-3 md:gap-4">
        <Skeleton className="h-7 w-52 rounded-[4px] bg-surface-container-high" />
        <Skeleton className="h-64 w-full rounded-[8px] bg-surface-container-high" />
      </div>
    </div>
  );
}

function SampleProfileDataNotice() {
  return (
    <p className="flex items-start gap-2.5 rounded-[8px] border border-outline-variant bg-surface-container-high px-4 py-3.5 font-body type-body-sm text-on-surface-variant">
      <Info className="size-4 mt-0.5 shrink-0 text-primary" aria-hidden="true" />
      <span>
        This is an illustrative sample profile. Real verified player data
        appears once Supabase environment credentials are configured.
      </span>
    </p>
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
        <BreadcrumbList className="gap-1 text-on-surface-variant">
          <BreadcrumbItem>
            <BreadcrumbLink asChild>
              <Link
                href="/players"
                className="font-label type-label-md text-on-surface-variant rounded-[4px] underline-offset-4 hover:text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                Players
              </Link>
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator className="text-outline" />
          <BreadcrumbItem className="min-w-0">
            <BreadcrumbPage className="font-label type-label-md text-on-surface truncate">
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

      {profileData.isSampleData ? <SampleProfileDataNotice /> : null}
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
