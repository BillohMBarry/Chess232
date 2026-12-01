"use client";

import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  CHESS_TIME_CONTROLS,
  TIME_CONTROL_LABELS,
  type ChessTimeControl,
} from "@/types/chess";
import { cn } from "@/lib/utils";

interface TimeControlTabsProperties {
  activeTimeControl: ChessTimeControl;
  onTimeControlChange: (selectedControl: ChessTimeControl) => void;
  ariaLabel?: string;
  fullWidthOnMobile?: boolean;
  className?: string;
}

export function TimeControlTabs({
  activeTimeControl,
  onTimeControlChange,
  ariaLabel = "Chess.com time control",
  fullWidthOnMobile = false,
  className,
}: TimeControlTabsProperties) {
  return (
    <Tabs
      value={activeTimeControl}
      onValueChange={(nextValue) =>
        onTimeControlChange(nextValue as ChessTimeControl)
      }
      className={cn(fullWidthOnMobile ? "w-full sm:w-auto" : "w-fit", className)}
    >
      <TabsList
        aria-label={ariaLabel}
        className={cn(
          "h-auto p-1 gap-1 rounded-[6px] border border-outline-variant bg-surface-container overflow-x-auto flex-nowrap",
          fullWidthOnMobile ? "w-full sm:w-auto flex" : "inline-flex"
        )}
      >
        {CHESS_TIME_CONTROLS.map((timeControl) => (
          <TabsTrigger
            key={timeControl}
            value={timeControl}
            className={cn(
              "px-4 py-1.5 rounded-[4px] font-label type-label-md whitespace-nowrap transition-colors duration-state-change shadow-none border-b-2 border-transparent",
              "text-on-surface-variant hover:text-on-surface",
              "data-active:bg-primary data-active:text-on-primary data-active:border-accent data-active:shadow-none",
              "data-[state=active]:bg-primary data-[state=active]:text-on-primary data-[state=active]:border-accent data-[state=active]:shadow-none",
              fullWidthOnMobile && "flex-1 sm:flex-initial"
            )}
          >
            {TIME_CONTROL_LABELS[timeControl]}
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  );
}
