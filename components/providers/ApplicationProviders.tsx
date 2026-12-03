"use client";

import { ClerkProvider, useUser } from "@clerk/nextjs";
import { useEffect, useRef, type ReactNode } from "react";
import posthog from "posthog-js";
import { TooltipProvider } from "@/components/ui/tooltip";
import { isClerkClientConfigured } from "@/lib/config/environment";

interface ApplicationProvidersProperties {
  children: ReactNode;
}

const clerkEditorialAppearance = {
  variables: {
    colorPrimary: "#173D32",
    colorBackground: "#FFFFFF",
    colorText: "#202521",
    colorTextSecondary: "#58605C",
    colorDanger: "#9E2A2B",
    colorSuccess: "#1F5E43",
    borderRadius: "6px",
  },
};

function PostHogIdentitySync() {
  const { isLoaded, user } = useUser();
  const previousUserIdReference = useRef<string | null>(null);

  useEffect(() => {
    if (!isLoaded) {
      return;
    }

    if (!user) {
      if (previousUserIdReference.current) {
        posthog.reset();
        previousUserIdReference.current = null;
      }
      return;
    }

    if (previousUserIdReference.current === user.id) {
      return;
    }

    if (previousUserIdReference.current) {
      posthog.reset();
    }

    const personProperties: Record<string, string> = {};
    if (user.primaryEmailAddress?.emailAddress) {
      personProperties.email = user.primaryEmailAddress.emailAddress;
    }
    if (user.fullName) {
      personProperties.name = user.fullName;
    }
    if (user.username) {
      personProperties.username = user.username;
    }

    posthog.identify(user.id, personProperties);
    previousUserIdReference.current = user.id;
  }, [isLoaded, user]);

  return null;
}

export function ApplicationProviders({
  children,
}: ApplicationProvidersProperties) {
  const contentWithTooltipProvider = (
    <TooltipProvider delayDuration={150}>{children}</TooltipProvider>
  );

  if (!isClerkClientConfigured()) {
    return contentWithTooltipProvider;
  }

  return (
    <ClerkProvider appearance={clerkEditorialAppearance}>
      <PostHogIdentitySync />
      {contentWithTooltipProvider}
    </ClerkProvider>
  );
}
