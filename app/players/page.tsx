import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { PageContainer } from "@/components/layout/PageContainer";
import { getFeaturedLeaderboardByTimeControl } from "@/lib/data/leaderboardQueries";
import { PlayersDirectoryGrid } from "@/features/players/components/PlayersDirectoryGrid";
import { createPageSocialMetadata } from "@/lib/seo/siteMetadata";

export const metadata: Metadata = createPageSocialMetadata({
  title: "Sierra Leone Chess Players",
  description:
    "Discover verified Sierra Leonean chess players competing on Chess.com from Freetown, Bo, Kenema, Makeni, and the global diaspora.",
  canonicalPath: "/players",
});

export default async function PlayersDirectoryPage() {
  const { entries: verifiedRapidPlayers } =
    await getFeaturedLeaderboardByTimeControl("rapid", 100);

  return (
    <main className="flex-1 py-8 md:py-10">
      <PageContainer className="flex flex-col gap-6 md:gap-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-outline-variant">
          <div>
            <h1 className="font-headline type-headline-lg-mobile md:type-headline-lg text-on-surface mb-1">
              Community Players
            </h1>
            <p className="font-body type-body-sm md:type-body-lg text-on-surface-variant">
              Browse verified Sierra Leone chess players locally and across the
              diaspora.
            </p>
          </div>
          <Button
            asChild
            className="self-start md:self-auto h-10 px-5 rounded-[6px] bg-primary text-on-primary hover:bg-secondary font-label type-label-lg"
          >
            <Link href="/join">Verify Your Account</Link>
          </Button>
        </div>

        <PlayersDirectoryGrid players={verifiedRapidPlayers} />
      </PageContainer>
    </main>
  );
}
