import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface PageContainerProperties {
  children: ReactNode;
  className?: string;
}

export function PageContainer({
  children,
  className,
}: PageContainerProperties) {
  return (
    <div className={cn("max-w-[1200px] mx-auto px-4 md:px-6 w-full", className)}>
      {children}
    </div>
  );
}
