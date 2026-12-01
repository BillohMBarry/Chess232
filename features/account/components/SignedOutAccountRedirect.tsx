"use client";

import type { ReactNode } from "react";
import { RedirectToSignIn, Show } from "@clerk/nextjs";

interface SignedOutAccountRedirectProperties {
  children: ReactNode;
}

export function SignedOutAccountRedirect({
  children,
}: SignedOutAccountRedirectProperties) {
  return (
    <>
      <Show when="signed-in">{children}</Show>
      <Show when="signed-out">
        <RedirectToSignIn />
      </Show>
    </>
  );
}
