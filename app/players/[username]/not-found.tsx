import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PageContainer } from "@/components/layout/PageContainer";

export default function PlayerProfileNotFoundPage() {
  return (
    <main className="flex-1 py-12 md:py-20">
      <PageContainer className="max-w-xl">
        <Card className="bg-surface-container border border-outline-variant ring-0 rounded-[8px] shadow-none p-8 text-center flex flex-col items-center gap-4">
          <h1 className="font-headline type-headline-md text-on-surface text-balance">
            Player Profile Not Found
          </h1>
          <p className="font-body type-body-md text-on-surface-variant">
            We could not find a verified Chess232 member matching that Chess.com
            username. If this is your handle, verify it to join the Sierra Leone
            national rankings.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Button
              asChild
              variant="outline"
              className="h-10 px-4 rounded-[6px] border-outline-variant bg-surface-container text-on-surface hover:bg-surface-container-high font-label type-label-md shadow-none"
            >
              <Link href="/leaderboard">Back to Leaderboard</Link>
            </Button>
            <Button
              asChild
              className="h-10 px-4 rounded-[6px] bg-primary text-on-primary hover:bg-secondary font-label type-label-md shadow-none"
            >
              <Link href="/join">Verify Your Handle</Link>
            </Button>
          </div>
        </Card>
      </PageContainer>
    </main>
  );
}
