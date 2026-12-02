import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { auth } from "@clerk/nextjs/server";
import { ArrowRight, Info } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { PageContainer } from "@/components/layout/PageContainer";
import { isSupabaseAdminConfigured } from "@/lib/config/environment";
import { getAuthenticatedPlayerContext } from "@/lib/data/currentPlayerQuery";
import { AccountProfileForm } from "@/features/account/components/AccountProfileForm";
import { ManualSyncActionCard } from "@/features/account/components/ManualSyncActionCard";
import { SignedOutAccountRedirect } from "@/features/account/components/SignedOutAccountRedirect";
import { NO_INDEX_ROBOTS_METADATA } from "@/lib/seo/siteMetadata";

export const metadata: Metadata = {
  title: "My Account",
  description:
    "Manage your Chess232 community profile and refresh your Chess.com ratings.",
  robots: NO_INDEX_ROBOTS_METADATA,
};

function AccountPageSkeleton() {
  return (
    <div className="flex flex-col gap-6">
      <Skeleton className="h-64 w-full rounded-[8px] bg-surface-container-high" />
      <Skeleton className="h-44 w-full rounded-[8px] bg-surface-container-high" />
    </div>
  );
}

async function AuthenticatedAccountContent() {
  if (!isSupabaseAdminConfigured()) {
    return (
      <Alert className="bg-surface-container-high border-outline-variant rounded-[8px]">
        <Info className="size-4 text-primary" aria-hidden="true" />
        <AlertDescription className="font-body type-body-sm text-on-surface-variant">
          Configure Supabase credentials in{" "}
          <code className="font-mono">.env.local</code> to access personal
          account management and manual syncing.
        </AlertDescription>
      </Alert>
    );
  }

  const playerContext = await getAuthenticatedPlayerContext();

  if (!playerContext.clerkUserId) {
    return (
      <Card className="bg-surface-container border border-outline-variant rounded-[8px] shadow-none p-8 flex flex-col gap-4">
        <h2 className="font-headline type-headline-md text-on-surface">
          Sign in required
        </h2>
        <p className="font-body type-body-md text-on-surface-variant">
          Please sign in to manage your Chess232 profile and sync settings.
        </p>
        <div>
          <Button
            asChild
            className="h-10 px-5 rounded-[6px] bg-primary text-on-primary hover:bg-secondary"
          >
            <Link href="/sign-in">Sign in</Link>
          </Button>
        </div>
      </Card>
    );
  }

  if (!playerContext.player || playerContext.player.accountStatus !== "verified") {
    return (
      <Card className="bg-surface-container border border-outline-variant rounded-[8px] shadow-none p-8 flex flex-col gap-4">
        <h2 className="font-headline type-headline-md text-on-surface">
          Complete Chess.com Verification
        </h2>
        <p className="font-body type-body-md text-on-surface-variant">
          Your account is signed in, but you have not finished verifying your
          Chess.com handle yet.
        </p>
        <div>
          <Button
            asChild
            className="h-10 px-5 rounded-[6px] bg-primary text-on-primary hover:bg-secondary font-label type-label-lg"
          >
            <Link href="/join">
              <span>Continue Verification</span>
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </Card>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between gap-4">
        <p className="font-body type-body-sm text-on-surface-variant">
          Signed in as verified member{" "}
          <span className="font-mono text-on-surface">
            @{playerContext.player.chesscomDisplayUsername}
          </span>
        </p>
        <Link
          href={`/players/${playerContext.player.chesscomUsername}`}
          className="inline-flex items-center gap-1 font-label type-label-md text-primary hover:text-secondary"
        >
          <span>View Public Profile</span>
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      </div>

      <AccountProfileForm player={playerContext.player} />

      <ManualSyncActionCard
        chesscomDisplayUsername={playerContext.player.chesscomDisplayUsername}
        lastSyncedAt={playerContext.player.lastSyncedAt}
      />
    </div>
  );
}

export default async function AccountPage() {
  await auth.protect();

  return (
    <main className="flex-1 py-8 md:py-12">
      <PageContainer className="max-w-3xl flex flex-col gap-6">
        <div className="pb-6 border-b border-outline-variant">
          <h1 className="font-headline type-headline-lg-mobile md:type-headline-lg text-on-surface mb-1">
            My Account
          </h1>
          <p className="font-body type-body-md text-on-surface-variant">
            Manage your Chess232 display details and Chess.com synchronization.
          </p>
        </div>

        <SignedOutAccountRedirect>
          <Suspense fallback={<AccountPageSkeleton />}>
            <AuthenticatedAccountContent />
          </Suspense>
        </SignedOutAccountRedirect>
      </PageContainer>
    </main>
  );
}
