import type { Metadata } from "next";
import Link from "next/link";
import { Calendar, Trophy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PageContainer } from "@/components/layout/PageContainer";
import { createPageSocialMetadata } from "@/lib/seo/siteMetadata";

export const metadata: Metadata = createPageSocialMetadata({
  title: "Tournaments",
  description:
    "Sierra Leone community chess tournaments and monthly honors coming in Phase 2 of Chess232.",
  canonicalPath: "/tournaments",
});

export default function TournamentsPage() {
  return (
    <main className="flex-1 py-8 md:py-12">
      <PageContainer className="max-w-4xl flex flex-col gap-8">
        <div className="pb-6 border-b border-outline-variant">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-[4px] bg-accent-container text-on-accent-container font-label type-label-sm mb-3">
            <Calendar className="size-3.5" aria-hidden="true" />
            <span>Phase 2 Roadmap</span>
          </div>
          <h1 className="font-headline type-headline-lg-mobile md:type-headline-lg text-on-surface mb-2">
            Community Tournaments
          </h1>
          <p className="font-body type-body-md md:type-body-lg text-on-surface-variant">
            Organized Sierra Leone online arenas, Swiss championships, and
            Players of the Month honors are scheduled for Phase 2.
          </p>
        </div>

        <Card className="bg-surface-container border border-outline-variant rounded-[8px] shadow-none p-6 md:p-8 flex flex-col gap-4">
          <div className="w-10 h-10 rounded-[6px] bg-primary-container text-on-primary-container flex items-center justify-center">
            <Trophy className="size-5" aria-hidden="true" />
          </div>
          <h2 className="font-headline type-headline-md text-on-surface">
            Verify your handle early to qualify
          </h2>
          <p className="font-body type-body-md text-on-surface-variant max-w-prose">
            Verified Chess232 players will automatically be eligible for
            upcoming Salone Chess arenas, monthly awards (Highest Rated, Most
            Improved, Most Active, Best Winning Streak, and Rising Player), and
            official national tournament standings.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Button
              asChild
              className="h-10 px-5 rounded-[6px] bg-primary text-on-primary hover:bg-secondary font-label type-label-lg"
            >
              <Link href="/join">Verify Chess.com Account</Link>
            </Button>
            <Button
              asChild
              variant="outline"
              className="h-10 px-5 rounded-[6px] border-outline-variant bg-surface-container text-on-surface shadow-none"
            >
              <Link href="/leaderboard">View National Rankings</Link>
            </Button>
          </div>
        </Card>
      </PageContainer>
    </main>
  );
}
