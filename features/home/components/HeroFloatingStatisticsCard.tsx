"use client";

import {
  useEffect,
  useId,
  useState,
  useSyncExternalStore,
  type FocusEvent,
} from "react";
import { ShieldCheck, Trophy, Users } from "lucide-react";
import type { CommunityStatisticsSummary } from "@/types/leaderboard";
import {
  buildHeroStatisticCardItems,
  type HeroStatisticIconVariant,
} from "@/features/home/components/heroStatisticCards";

export const HERO_STATISTIC_ROTATION_INTERVAL_MS = 3600;

interface HeroFloatingStatisticsCardProperties {
  statistics: CommunityStatisticsSummary;
}

function subscribeToReducedMotionPreference(
  onStoreChange: () => void
): () => void {
  const reducedMotionMediaQuery = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  );
  reducedMotionMediaQuery.addEventListener("change", onStoreChange);
  return () => {
    reducedMotionMediaQuery.removeEventListener("change", onStoreChange);
  };
}

function getReducedMotionSnapshot(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function getReducedMotionServerSnapshot(): boolean {
  return false;
}

function renderStatisticCardIcon(iconVariant: HeroStatisticIconVariant) {
  switch (iconVariant) {
    case "rating":
      return <Trophy className="size-5" aria-hidden="true" />;
    case "players":
      return <ShieldCheck className="size-5" aria-hidden="true" />;
    case "community":
    default:
      return <Users className="size-5" aria-hidden="true" />;
  }
}

export function HeroFloatingStatisticsCard({
  statistics,
}: HeroFloatingStatisticsCardProperties) {
  const sparklineGradientIdentifier = useId();
  const [activeCardIndex, setActiveCardIndex] = useState<number>(0);
  const [isInteractionPaused, setIsInteractionPaused] =
    useState<boolean>(false);

  const prefersReducedMotion = useSyncExternalStore(
    subscribeToReducedMotionPreference,
    getReducedMotionSnapshot,
    getReducedMotionServerSnapshot
  );

  const statisticCardItems = buildHeroStatisticCardItems(statistics);
  const activeStatisticCard =
    statisticCardItems[activeCardIndex] ?? statisticCardItems[0];

  useEffect(() => {
    if (
      prefersReducedMotion ||
      isInteractionPaused ||
      statisticCardItems.length <= 1
    ) {
      return;
    }

    const rotationTimeoutIdentifier = window.setTimeout(() => {
      setActiveCardIndex(
        (previousCardIndex) =>
          (previousCardIndex + 1) % statisticCardItems.length
      );
    }, HERO_STATISTIC_ROTATION_INTERVAL_MS);

    return () => {
      window.clearTimeout(rotationTimeoutIdentifier);
    };
  }, [
    prefersReducedMotion,
    isInteractionPaused,
    statisticCardItems.length,
    activeCardIndex,
  ]);

  function handleSelectStatisticCard(targetIndex: number) {
    setActiveCardIndex(targetIndex);
  }

  function handlePauseOnInteraction() {
    setIsInteractionPaused(true);
  }

  function handleResumeAfterPointerLeave() {
    setIsInteractionPaused(false);
  }

  function handleResumeAfterFocusLeave(
    blurEvent: FocusEvent<HTMLDivElement>
  ) {
    const nextFocusedElement = blurEvent.relatedTarget as Node | null;
    if (!blurEvent.currentTarget.contains(nextFocusedElement)) {
      setIsInteractionPaused(false);
    }
  }

  return (
    <div
      className="hero-floating-card-region"
      onMouseEnter={handlePauseOnInteraction}
      onMouseLeave={handleResumeAfterPointerLeave}
      onFocus={handlePauseOnInteraction}
      onBlur={handleResumeAfterFocusLeave}
    >
      <div className="hero-floating-card-stage">
        <div
          className="hero-floating-card-oscillator"
          data-hero-floating-card="true"
        >
          <div className="hero-floating-card-surface px-3.5 sm:px-4 py-3 sm:py-3.5">
            <div
              key={activeStatisticCard.identifier}
              className="hero-statistic-slide-content flex items-center gap-2.5 sm:gap-3.5"
              data-active-statistic={activeStatisticCard.identifier}
            >
              <div className="size-10 sm:size-11 rounded-full bg-success-container text-success flex items-center justify-center shrink-0">
                {renderStatisticCardIcon(activeStatisticCard.iconVariant)}
              </div>

              <div className="min-w-0 flex-1">
                <span className="sr-only">
                  {activeStatisticCard.accessibleTitle}:{" "}
                </span>
                <p className="font-display text-[1.25rem] sm:text-[1.375rem] leading-tight font-bold tracking-tight text-on-surface tabular-nums">
                  {activeStatisticCard.formattedValue}
                </p>
                <p className="font-body text-[0.75rem] sm:text-[0.8125rem] leading-snug text-on-surface-variant truncate">
                  {activeStatisticCard.caption}
                </p>
              </div>

              <svg
                width="62"
                height="32"
                viewBox="0 0 62 32"
                fill="none"
                aria-hidden="true"
                className="w-[50px] h-[26px] sm:w-[62px] sm:h-[32px] shrink-0 text-success"
              >
                <defs>
                  <linearGradient
                    id={sparklineGradientIdentifier}
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop
                      offset="0%"
                      stopColor="currentColor"
                      stopOpacity="0.22"
                    />
                    <stop
                      offset="100%"
                      stopColor="currentColor"
                      stopOpacity="0"
                    />
                  </linearGradient>
                </defs>
                <path
                  d={activeStatisticCard.sparklineFillPath}
                  fill={`url(#${sparklineGradientIdentifier})`}
                />
                <path
                  d={activeStatisticCard.sparklinePath}
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M53.5 5H58.5V10"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
          </div>
        </div>
      </div>

      <div
        role="group"
        className="hero-floating-card-controls"
        aria-label="Community highlight controls"
      >
        <div className="flex items-center gap-1.5">
          {statisticCardItems.map((statisticCardItem, cardIndex) => {
            const isSelectedCard = cardIndex === activeCardIndex;

            return (
              <button
                key={statisticCardItem.identifier}
                type="button"
                onClick={() => handleSelectStatisticCard(cardIndex)}
                aria-label={`Show ${statisticCardItem.accessibleTitle.toLowerCase()}`}
                aria-current={isSelectedCard ? "true" : undefined}
                className="inline-flex items-center justify-center py-2 px-1 rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                <span
                  aria-hidden="true"
                  className={
                    isSelectedCard
                      ? "block h-1.5 w-4 rounded-full bg-primary transition-all duration-state-change"
                      : "block h-1.5 w-1.5 rounded-full bg-outline/35 hover:bg-outline/65 transition-all duration-state-change"
                  }
                />
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
