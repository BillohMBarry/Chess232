"use client";

import { useMemo, useState, type KeyboardEvent } from "react";
import { Card } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatChartAxisDate } from "@/lib/format/formatDates";
import {
  formatRatingDelta,
  formatRatingNumber,
} from "@/lib/format/formatPlayerDisplay";
import {
  TIME_CONTROL_LABELS,
  type ChessTimeControl,
  type RatingChartTimeframe,
} from "@/types/chess";
import type { RatingHistoryPoint } from "@/types/player";
import { cn } from "@/lib/utils";

interface RatingProgressionChartProperties {
  timeControl: ChessTimeControl;
  historyPoints: RatingHistoryPoint[];
}

const CHART_TIMEFRAME_OPTIONS: Array<{
  value: RatingChartTimeframe;
  desktopLabel: string;
  mobileLabel: string;
  windowDays: number | null;
}> = [
  { value: "7d", desktopLabel: "7 days", mobileLabel: "7d", windowDays: 7 },
  { value: "30d", desktopLabel: "30 days", mobileLabel: "30d", windowDays: 30 },
  { value: "90d", desktopLabel: "90 days", mobileLabel: "90d", windowDays: 90 },
  { value: "all", desktopLabel: "All time", mobileLabel: "All", windowDays: null },
];

/** Above this many points, only the active point is drawn so the line stays legible. */
const MAXIMUM_POINTS_WITH_VISIBLE_MARKERS = 40;

/** Vertical breathing room (as a fraction of plot height) above and below the line. */
const PLOT_VERTICAL_INSET_FRACTION = 0.08;

export function RatingProgressionChart({
  timeControl,
  historyPoints,
}: RatingProgressionChartProperties) {
  const [selectedTimeframe, setSelectedTimeframe] =
    useState<RatingChartTimeframe>("30d");
  const [focusedPointSelection, setFocusedPointSelection] = useState<{
    timeControl: ChessTimeControl;
    timeframe: RatingChartTimeframe;
    pointIndex: number;
  } | null>(null);

  const focusedPointIndex =
    focusedPointSelection !== null &&
    focusedPointSelection.timeControl === timeControl &&
    focusedPointSelection.timeframe === selectedTimeframe
      ? focusedPointSelection.pointIndex
      : null;

  function selectFocusedPoint(pointIndex: number | null) {
    if (pointIndex === null) {
      setFocusedPointSelection(null);
      return;
    }

    setFocusedPointSelection({
      timeControl,
      timeframe: selectedTimeframe,
      pointIndex,
    });
  }

  const visiblePoints = useMemo(() => {
    if (historyPoints.length === 0) {
      return [];
    }

    const sortedPoints = [...historyPoints].sort((firstPoint, secondPoint) =>
      firstPoint.snapshotDate.localeCompare(secondPoint.snapshotDate)
    );

    const activeOption = CHART_TIMEFRAME_OPTIONS.find(
      (option) => option.value === selectedTimeframe
    );

    if (!activeOption?.windowDays) {
      return sortedPoints;
    }

    const latestPointDate = new Date(
      `${sortedPoints[sortedPoints.length - 1].snapshotDate}T00:00:00Z`
    ).getTime();
    const cutoffMilliseconds =
      latestPointDate - activeOption.windowDays * 24 * 60 * 60 * 1000;

    const pointsInWindow = sortedPoints.filter(
      (point) =>
        new Date(`${point.snapshotDate}T00:00:00Z`).getTime() >=
        cutoffMilliseconds
    );

    return pointsInWindow.length >= 2
      ? pointsInWindow
      : sortedPoints.slice(-Math.min(sortedPoints.length, 4));
  }, [historyPoints, selectedTimeframe]);

  const timeControlLabel = TIME_CONTROL_LABELS[timeControl];

  const chartGeometry = useMemo(() => {
    if (visiblePoints.length < 2) {
      return null;
    }

    const rawRatings = visiblePoints.map((point) => point.rating);
    const minimumRating = Math.min(...rawRatings);
    const maximumRating = Math.max(...rawRatings);
    const ratingPadding = Math.max(
      15,
      Math.round((maximumRating - minimumRating) * 0.2)
    );
    const domainMinimum = Math.floor((minimumRating - ratingPadding) / 10) * 10;
    const domainMaximum = Math.ceil((maximumRating + ratingPadding) / 10) * 10;
    const domainSpan = Math.max(20, domainMaximum - domainMinimum);

    const plotHeightFraction = 1 - PLOT_VERTICAL_INSET_FRACTION * 2;

    const convertRatingToTopFraction = (rating: number) =>
      PLOT_VERTICAL_INSET_FRACTION +
      (1 - (rating - domainMinimum) / domainSpan) * plotHeightFraction;

    const plottedPoints = visiblePoints.map((point, index) => ({
      leftFraction: index / (visiblePoints.length - 1),
      topFraction: convertRatingToTopFraction(point.rating),
      snapshotDate: point.snapshotDate,
      rating: point.rating,
    }));

    const svgPathData = plottedPoints
      .map(
        (plottedPoint, index) =>
          `${index === 0 ? "M" : "L"} ${(plottedPoint.leftFraction * 100).toFixed(2)} ${(plottedPoint.topFraction * 100).toFixed(2)}`
      )
      .join(" ");

    const yAxisTicks = [0, 1, 2, 3].map((stepIndex) => {
      const tickRating = Math.round(domainMaximum - (stepIndex / 3) * domainSpan);
      return {
        tickRating,
        topFraction: convertRatingToTopFraction(tickRating),
      };
    });

    const middlePointIndex = Math.floor(plottedPoints.length / 2);
    const firstPoint = plottedPoints[0];
    const lastPoint = plottedPoints[plottedPoints.length - 1];

    return {
      plottedPoints,
      svgPathData,
      yAxisTicks,
      middlePoint:
        plottedPoints.length > 2 ? plottedPoints[middlePointIndex] : null,
      firstPoint,
      lastPoint,
      netWindowChange: lastPoint.rating - firstPoint.rating,
    };
  }, [visiblePoints]);

  const activePointIndex =
    chartGeometry === null
      ? null
      : focusedPointIndex !== null &&
          focusedPointIndex < chartGeometry.plottedPoints.length
        ? focusedPointIndex
        : chartGeometry.plottedPoints.length - 1;

  const highlightedPoint =
    chartGeometry && activePointIndex !== null
      ? chartGeometry.plottedPoints[activePointIndex]
      : null;

  const shouldShowAllMarkers =
    (chartGeometry?.plottedPoints.length ?? 0) <=
    MAXIMUM_POINTS_WITH_VISIBLE_MARKERS;

  function handlePlotKeyDown(keyboardEvent: KeyboardEvent<HTMLDivElement>) {
    if (!chartGeometry || activePointIndex === null) {
      return;
    }

    const lastIndex = chartGeometry.plottedPoints.length - 1;
    const nextIndexByKey: Record<string, number> = {
      ArrowLeft: Math.max(0, activePointIndex - 1),
      ArrowRight: Math.min(lastIndex, activePointIndex + 1),
      Home: 0,
      End: lastIndex,
    };

    if (keyboardEvent.key in nextIndexByKey) {
      keyboardEvent.preventDefault();
      selectFocusedPoint(nextIndexByKey[keyboardEvent.key]);
    }
  }

  return (
    <Card className="lg:col-span-8 bg-surface-container border border-outline-variant ring-0 rounded-[8px] shadow-none p-5 md:p-6 flex flex-col justify-between gap-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 md:gap-4">
        <div>
          <h2 className="font-headline type-headline-sm md:type-headline-md text-on-surface">
            {timeControlLabel} Rating Progression
          </h2>
          <p
            aria-live="polite"
            className="font-body type-body-sm text-on-surface-variant tabular-nums"
          >
            {highlightedPoint && chartGeometry
              ? `${formatChartAxisDate(highlightedPoint.snapshotDate)} · ${formatRatingNumber(highlightedPoint.rating)} · ${formatRatingDelta(chartGeometry.netWindowChange)} since ${formatChartAxisDate(chartGeometry.firstPoint.snapshotDate)}`
              : `Synchronized Chess.com ${timeControlLabel} rating history`}
          </p>
        </div>

        <Tabs
          value={selectedTimeframe}
          onValueChange={(nextRange) => {
            setSelectedTimeframe(nextRange as RatingChartTimeframe);
            selectFocusedPoint(null);
          }}
          className="w-full sm:w-fit"
        >
          <TabsList
            aria-label="Chart timeframe"
            className="h-auto p-1 gap-1 rounded-[6px] border border-outline-variant bg-surface-container-low w-full sm:w-auto flex"
          >
            {CHART_TIMEFRAME_OPTIONS.map((option) => (
              <TabsTrigger
                key={option.value}
                value={option.value}
                className="flex-1 sm:flex-initial px-2.5 md:px-3 py-1 rounded-[4px] font-label type-label-sm whitespace-nowrap shadow-none text-on-surface-variant hover:text-on-surface focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring data-active:bg-primary data-active:text-on-primary data-[state=active]:bg-primary data-[state=active]:text-on-primary"
              >
                <span className="sm:hidden">{option.mobileLabel}</span>
                <span className="hidden sm:inline">{option.desktopLabel}</span>
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </div>

      {!chartGeometry ? (
        <div className="h-44 md:h-52 flex items-center justify-center rounded-[6px] border border-dashed border-outline-variant bg-surface-container-low px-4 text-center">
          <p className="font-body type-body-sm text-on-surface-variant max-w-sm">
            Not enough synchronized {timeControlLabel} rating snapshots yet to
            plot a progression curve. Completed games will appear after the next
            Chess.com sync.
          </p>
        </div>
      ) : (
        <div className="flex gap-3 pt-2">
          <div
            aria-hidden="true"
            className="relative w-10 shrink-0 h-44 md:h-52"
          >
            {chartGeometry.yAxisTicks.map((tick, tickIndex) => (
              <span
                key={`${tickIndex}-${tick.tickRating}`}
                className="absolute right-0 -translate-y-1/2 font-mono type-mono-sm text-on-surface-variant"
                style={{ top: `${tick.topFraction * 100}%` }}
              >
                {formatRatingNumber(tick.tickRating)}
              </span>
            ))}
          </div>

          <div className="flex-1 min-w-0 flex flex-col gap-2">
            <div
              role="group"
              tabIndex={0}
              aria-label={`${timeControlLabel} rating chart: ${formatRatingNumber(chartGeometry.firstPoint.rating)} on ${formatChartAxisDate(chartGeometry.firstPoint.snapshotDate)} to ${formatRatingNumber(chartGeometry.lastPoint.rating)} on ${formatChartAxisDate(chartGeometry.lastPoint.snapshotDate)}. Use the left and right arrow keys to inspect each point.`}
              onKeyDown={handlePlotKeyDown}
              onMouseLeave={() => selectFocusedPoint(null)}
              onBlur={() => selectFocusedPoint(null)}
              className="relative h-44 md:h-52 rounded-[4px] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                className="absolute inset-0 size-full overflow-visible"
              >
                {chartGeometry.yAxisTicks.map((tick, tickIndex) => (
                  <line
                    key={`${tickIndex}-${tick.tickRating}`}
                    x1="0"
                    x2="100"
                    y1={tick.topFraction * 100}
                    y2={tick.topFraction * 100}
                    className="stroke-outline-variant"
                    strokeWidth="1"
                    vectorEffect="non-scaling-stroke"
                  />
                ))}

                <path
                  d={chartGeometry.svgPathData}
                  fill="none"
                  className="stroke-primary"
                  strokeWidth="2.5"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  vectorEffect="non-scaling-stroke"
                />
              </svg>

              {chartGeometry.plottedPoints.map((plottedPoint, index) => {
                const isActivePoint = index === activePointIndex;

                if (!shouldShowAllMarkers && !isActivePoint) {
                  return null;
                }

                return (
                  <span
                    key={`${plottedPoint.snapshotDate}-${index}`}
                    aria-hidden="true"
                    title={`${formatChartAxisDate(plottedPoint.snapshotDate)}: ${formatRatingNumber(plottedPoint.rating)}`}
                    onPointerEnter={() => selectFocusedPoint(index)}
                    onClick={() => selectFocusedPoint(index)}
                    className="absolute size-6 -translate-x-1/2 -translate-y-1/2 flex items-center justify-center cursor-pointer"
                    style={{
                      left: `${plottedPoint.leftFraction * 100}%`,
                      top: `${plottedPoint.topFraction * 100}%`,
                    }}
                  >
                    <span
                      className={cn(
                        "rounded-full border-primary transition-[width,height,background-color] duration-state-change",
                        isActivePoint
                          ? "size-2.5 border-2 bg-accent"
                          : "size-1.5 border-[1.5px] bg-surface-container"
                      )}
                    />
                  </span>
                );
              })}
            </div>

            <div
              aria-hidden="true"
              className="relative h-4 font-mono type-mono-sm text-on-surface-variant"
            >
              <span className="absolute left-0">
                {formatChartAxisDate(chartGeometry.firstPoint.snapshotDate)}
              </span>
              {chartGeometry.middlePoint ? (
                <span
                  className="absolute -translate-x-1/2"
                  style={{
                    left: `${chartGeometry.middlePoint.leftFraction * 100}%`,
                  }}
                >
                  {formatChartAxisDate(chartGeometry.middlePoint.snapshotDate)}
                </span>
              ) : null}
              <span className="absolute right-0">
                {formatChartAxisDate(chartGeometry.lastPoint.snapshotDate)}
              </span>
            </div>
          </div>
        </div>
      )}
    </Card>
  );
}
