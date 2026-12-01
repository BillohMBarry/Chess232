import { Show, UserButton } from "@clerk/nextjs";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { isClerkServerConfigured } from "@/lib/config/environment";

function SignedOutHeaderActions() {
  return (
    <>
      <Link
        href="/sign-in"
        className="hidden lg:inline-flex items-center justify-center h-9 px-3 rounded-[8px] font-label type-label-lg text-on-surface hover:text-primary hover:bg-surface-container-high focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring transition-colors duration-state-change whitespace-nowrap"
      >
        Sign in
      </Link>
      <Button
        asChild
        className="h-9 px-3 sm:px-3.5 lg:px-4 rounded-[8px] bg-primary text-on-primary hover:bg-secondary font-label type-label-md lg:type-label-lg whitespace-nowrap"
      >
        <Link href="/join">
          <span className="sm:hidden">Join</span>
          <span className="hidden sm:inline">Join community</span>
        </Link>
      </Button>
    </>
  );
}

export async function HeaderAuthControls() {
  if (!isClerkServerConfigured()) {
    return <SignedOutHeaderActions />;
  }

  return (
    <>
      <Show when="signed-out">
        <SignedOutHeaderActions />
      </Show>
      <Show when="signed-in">
        <Link
          href="/account"
          className="hidden lg:inline-flex items-center justify-center h-9 px-2.5 rounded-[8px] font-label type-label-lg text-on-surface hover:text-primary hover:bg-surface-container-high focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring transition-colors duration-state-change whitespace-nowrap"
        >
          My account
        </Link>
        <Button
          asChild
          variant="outline"
          className="hidden lg:inline-flex h-9 px-3 rounded-[8px] border-outline-variant bg-surface-container-low text-primary hover:bg-surface-container-high font-label type-label-md whitespace-nowrap"
        >
          <Link href="/join">Verify handle</Link>
        </Button>
        <UserButton
          appearance={{
            elements: {
              avatarBox: "size-9 border border-outline-variant",
            },
          }}
        />
      </Show>
    </>
  );
}
