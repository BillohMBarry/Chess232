import { ClerkProvider } from "@clerk/nextjs";
import type { ReactNode } from "react";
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
      {contentWithTooltipProvider}
    </ClerkProvider>
  );
}
