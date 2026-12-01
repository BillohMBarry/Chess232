import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PageContainer } from "@/components/layout/PageContainer";

export const metadata: Metadata = {
  title: "About Salone Chess",
  description:
    "Learn how Chess232 tracks Sierra Leonean chess players using the official Chess.com Published Data API.",
};

export default function AboutPage() {
  return (
    <main className="flex-1 py-8 md:py-12">
      <PageContainer className="max-w-4xl flex flex-col gap-8">
        <div className="pb-6 border-b border-outline-variant">
          <h1 className="font-headline type-headline-lg-mobile md:type-headline-lg text-on-surface mb-2">
            About Chess232
          </h1>
          <p className="font-body type-body-md md:type-body-lg text-on-surface-variant">
            A unified national leaderboard and player directory for Sierra
            Leonean chess players locally and across the global diaspora.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card className="bg-surface-container border border-outline-variant rounded-[8px] shadow-none p-6 flex flex-col gap-3">
            <h2 className="font-headline type-headline-md text-on-surface">
              How Rankings Work
            </h2>
            <p className="font-body type-body-md text-on-surface-variant">
              Games are played on <strong>Chess.com</strong>. Chess232 uses your
              official Chess.com Rapid, Blitz, and Bullet ratings as the source
              of truth and calculates your national standing across verified
              Sierra Leonean players.
            </p>
          </Card>

          <Card className="bg-surface-container border border-outline-variant rounded-[8px] shadow-none p-6 flex flex-col gap-3">
            <h2 className="font-headline type-headline-md text-on-surface">
              Automatic Synchronization
            </h2>
            <p className="font-body type-body-md text-on-surface-variant">
              Chess232 syncs serially with Chess.com&apos;s Published Data API
              on a recurring schedule. Because Chess.com caches public profiles
              and stats periodically, every leaderboard displays a clear{" "}
              <span className="font-mono type-mono-sm">Last synced</span>{" "}
              timestamp.
            </p>
          </Card>
        </div>

        <Card
          id="guidelines"
          className="bg-surface-container border border-outline-variant rounded-[8px] shadow-none p-6 md:p-8 flex flex-col gap-4"
        >
          <h2 className="font-headline type-headline-md text-on-surface">
            Verification &amp; Community Guidelines
          </h2>
          <ul className="list-disc list-inside flex flex-col gap-2 font-body type-body-md text-on-surface-variant">
            <li>
              Every player verifies ownership of their Chess.com handle using a
              temporary verification code placed in their Chess.com{" "}
              <strong>Location</strong> field.
            </li>
            <li>
              Each person may claim only one active Chess.com account on
              Chess232.
            </li>
            <li>
              Accounts closed by Chess.com for fair play violations are
              ineligible for the national leaderboard.
            </li>
            <li>
              Both players living in Sierra Leone and Sierra Leoneans in the
              diaspora are welcome to represent Salone Chess.
            </li>
          </ul>
          <div className="pt-2">
            <Button
              asChild
              className="h-10 px-5 rounded-[6px] bg-primary text-on-primary hover:bg-secondary font-label type-label-lg"
            >
              <Link href="/join">Join the Community</Link>
            </Button>
          </div>
        </Card>
      </PageContainer>
    </main>
  );
}
