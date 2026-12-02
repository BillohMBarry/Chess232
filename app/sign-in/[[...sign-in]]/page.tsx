import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { SignIn } from "@clerk/nextjs";
import { Info } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PageContainer } from "@/components/layout/PageContainer";
import { isClerkClientConfigured } from "@/lib/config/environment";
import { NO_INDEX_ROBOTS_METADATA } from "@/lib/seo/siteMetadata";

export const metadata: Metadata = {
  title: "Sign In",
  robots: NO_INDEX_ROBOTS_METADATA,
};

function SignInWidget() {
  if (!isClerkClientConfigured()) {
    return (
      <Card className="bg-surface-container border border-outline-variant rounded-[8px] shadow-none p-6 max-w-md w-full flex flex-col gap-4">
        <Alert className="bg-surface-container-high border-outline-variant">
          <Info className="size-4 text-primary" aria-hidden="true" />
          <AlertTitle className="font-label type-label-md text-on-surface">
            Clerk Not Configured Yet
          </AlertTitle>
          <AlertDescription className="font-body type-body-sm text-on-surface-variant">
            Add <code className="font-mono">NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY</code>{" "}
            and <code className="font-mono">CLERK_SECRET_KEY</code> to{" "}
            <code className="font-mono">.env.local</code> to enable sign-in.
          </AlertDescription>
        </Alert>
        <Button asChild variant="outline" className="w-full rounded-[6px]">
          <Link href="/leaderboard">Explore Public Leaderboard</Link>
        </Button>
      </Card>
    );
  }

  return <SignIn path="/sign-in" routing="path" signUpUrl="/sign-up" />;
}

export default function SignInPage() {
  return (
    <main className="flex-1 py-12 flex items-center justify-center">
      <PageContainer className="flex flex-col items-center gap-6">
        <Suspense fallback={null}>
          <SignInWidget />
        </Suspense>
      </PageContainer>
    </main>
  );
}
