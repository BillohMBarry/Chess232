import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { ArrowRight, Info, ShieldCheck } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { PageContainer } from "@/components/layout/PageContainer";
import {
  isClerkServerConfigured,
  isSupabaseAdminConfigured,
} from "@/lib/config/environment";
import { getAuthenticatedPlayerContext } from "@/lib/data/currentPlayerQuery";
import { JoinCommunityWizard } from "@/features/verification/components/JoinCommunityWizard";
import type { VerificationChallengeClientPayload } from "@/lib/verification/verificationTiming";
import { createPageSocialMetadata } from "@/lib/seo/siteMetadata";

export const metadata: Metadata = createPageSocialMetadata({
  title: "Join the Sierra Leone Chess Community",
  description:
    "Verify your Chess.com username in minutes and join Sierra Leone's national Rapid, Blitz, and Bullet leaderboards.",
  canonicalPath: "/join",
});

function JoinFlowSkeleton() {
  return (
    <Card className="bg-surface-container border border-outline-variant rounded-[8px] shadow-none p-8 flex flex-col gap-4">
      <Skeleton className="h-7 w-64 bg-surface-container-high" />
      <Skeleton className="h-4 w-full bg-surface-container-high" />
      <Skeleton className="h-10 w-full bg-surface-container-high" />
      <Skeleton className="h-10 w-full bg-surface-container-high" />
    </Card>
  );
}

async function AuthenticatedJoinFlow() {
  const isEnvironmentReady =
    isClerkServerConfigured() && isSupabaseAdminConfigured();

  if (!isEnvironmentReady) {
    return (
      <Card className="bg-surface-container border border-outline-variant rounded-[8px] shadow-none p-6 md:p-8 flex flex-col gap-5">
        <Alert className="bg-surface-container-high border-outline-variant rounded-[6px]">
          <Info className="size-4 text-primary" aria-hidden="true" />
          <AlertTitle className="font-label type-label-md text-on-surface">
            Environment Configuration Required
          </AlertTitle>
          <AlertDescription className="font-body type-body-sm text-on-surface-variant">
            Copy <code className="font-mono type-mono-sm">.env.example</code> to{" "}
            <code className="font-mono type-mono-sm">.env.local</code> with your
            Clerk and Supabase keys to enable live account sign-in and Chess.com
            ownership verification.
          </AlertDescription>
        </Alert>

        <div className="flex flex-col gap-2">
          <h2 className="font-headline type-headline-md text-on-surface">
            How Chess232 Verification Works
          </h2>
          <ol className="list-decimal list-inside flex flex-col gap-2 font-body type-body-md text-on-surface-variant">
            <li>Sign in or create a free Chess232 account with Clerk.</li>
            <li>
              Submit your Full Name, Sierra Leone or Diaspora city, and public
              Chess.com username.
            </li>
            <li>
              Place the temporary <code className="font-mono">CHESS232-XXXXXX</code>{" "}
              code in your Chess.com <strong>Location</strong> field and click
              Verify.
            </li>
            <li>
              Chess232 confirms ownership, imports your last 6 months of games,
              and publishes you immediately to the national rankings.
            </li>
          </ol>
        </div>
      </Card>
    );
  }

  const playerContext = await getAuthenticatedPlayerContext();

  if (!playerContext.clerkUserId) {
    return (
      <Card className="bg-surface-container border border-outline-variant rounded-[8px] shadow-none p-6 md:p-8 flex flex-col gap-5">
        <div className="inline-flex items-center gap-2 self-start px-2.5 py-1 rounded-[4px] bg-primary-container text-on-primary-container font-label type-label-sm">
          <ShieldCheck className="size-4" aria-hidden="true" />
          <span>Verified Account Ownership</span>
        </div>

        <div>
          <h2 className="font-headline type-headline-md text-on-surface mb-2">
            Create an account to claim your Chess.com handle
          </h2>
          <p className="font-body type-body-md text-on-surface-variant">
            Signing in lets you verify ownership of your Chess.com profile,
            update your city or diaspora details, and prevent impersonation on
            Sierra Leone&apos;s national rankings.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <Button
            asChild
            className="h-11 px-6 rounded-[6px] bg-primary text-on-primary hover:bg-secondary font-label type-label-lg"
          >
            <Link href="/sign-up">
              <span>Create Account</span>
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </Button>
          <Button
            asChild
            variant="outline"
            className="h-11 px-6 rounded-[6px] border-outline-variant bg-surface-container text-on-surface hover:bg-surface-container-high font-label type-label-lg shadow-none"
          >
            <Link href="/sign-in">Sign in</Link>
          </Button>
        </div>
      </Card>
    );
  }

  const initialChallengePayload: VerificationChallengeClientPayload | null =
    playerContext.activeChallenge
      ? {
          challengeId: playerContext.activeChallenge.challengeId,
          verificationCode: playerContext.activeChallenge.verificationCode,
          createdAt: playerContext.activeChallenge.createdAt,
          expiresAt: playerContext.activeChallenge.expiresAt,
          serverNow:
            playerContext.serverNowIso ??
            playerContext.activeChallenge.createdAt,
          chesscomUsername: playerContext.activeChallenge.chesscomUsername,
          displayUsername:
            playerContext.player?.chesscomDisplayUsername ??
            playerContext.activeChallenge.chesscomUsername,
          profileUrl:
            playerContext.player?.chesscomProfileUrl ??
            `https://www.chess.com/member/${playerContext.activeChallenge.chesscomUsername}`,
          attemptCount: playerContext.activeChallenge.attemptCount,
          maxAttempts: playerContext.activeChallenge.maxAttempts,
          nextVerifyAvailableAt:
            playerContext.activeChallenge.nextVerifyAvailableAt,
          lastObservedLocation:
            playerContext.activeChallenge.lastObservedLocation,
        }
      : null;

  return (
    <JoinCommunityWizard
      existingPlayer={playerContext.player}
      initialActiveChallenge={initialChallengePayload}
    />
  );
}

export default function JoinCommunityPage() {
  return (
    <main className="flex-1 py-8 md:py-12">
      <PageContainer className="max-w-3xl flex flex-col gap-6 md:gap-8">
        <div className="pb-6 border-b border-outline-variant">
          <h1 className="font-headline type-headline-lg-mobile md:type-headline-lg text-on-surface mb-2">
            Join the Sierra Leone Chess Community
          </h1>
          <p className="font-body type-body-md md:type-body-lg text-on-surface-variant">
            Play your games on Chess.com and track your national Rapid, Blitz,
            and Bullet rankings on Chess232.
          </p>
        </div>

        <Suspense fallback={<JoinFlowSkeleton />}>
          <AuthenticatedJoinFlow />
        </Suspense>
      </PageContainer>
    </main>
  );
}
