"use client";

import { useMemo, useState } from "react";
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

export function RatingProgressionChart({
  timeControl,
  historyPoints,
}: RatingProgressionChartProperties) {
  const [selectedTimeframe, setSelectedTimeframe] =
    useState<RatingChartTimeframe>("30d");
  const [focusedPointIndex, setFocusedPointIndex] = useState<number | null>(
    null
  );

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

    const chartLeftX = 52;
    const chartRightX = 620;
    const chartTopY = 20;
    const chartBottomY = 170;

    const rawRatings = visiblePoints.map((point) => point.rating);
    const minRating = Math.min(...rawRatings);
    const maxRating = Math.max(...rawRatings);
    const ratingPadding = Math.max(15, Math.round((maxRating - minRating) * 0.2));
    const domainMin = Math.floor((minRating - ratingPadding) / 10) * 10;
    const domainMax = Math.ceil((maxRating + ratingPadding) / 10) * 10;
    const domainSpan = Math.max(20, domainMax - domainMin);

    const mappedCoordinates = visiblePoints.map((point, index) => {
      const horizontalFraction =
        visiblePoints.length === 1 ? 1 : index / (visiblePoints.length - 1);
      const xPosition =
        chartLeftX + horizontalFraction * (chartRightX - chartLeftX);
      const verticalFraction = (point.rating - domainMin) / domainSpan;
      const yPosition =
        chartBottomY - verticalFraction * (chartBottomY - chartTopY);

      return {
        xPosition: Number(xPosition.toFixed(1)),
        yPosition: Number(yPosition.toFixed(1)),
        snapshotDate: point.snapshotDate,
        rating: point.rating,
      };
    });

    const svgPathData = mappedCoordinates
      .map(
        (coordinate, index) =>
          `${index === 0 ? "M" : "L"} ${coordinate.xPosition} ${coordinate.yPosition}`
      )
      .join(" ");

    const yAxisTicks = [0, 1, 2, 3].map((stepIndex) => {
      const fractionFromTop = stepIndex / 3;
      const yCoordinate =
        chartTopY + fractionFromTop * (chartBottomY - chartTopY);
      const tickRating = Math.round(domainMax - fractionFromTop * domainSpan);

      return {
        yCoordinate: Number(yCoordinate.toFixed(1)),
        tickRating,
      };
    });

    const netWindowChange =
      visiblePoints[visiblePoints.length - 1].rating - visiblePoints[0].rating;

    return {
      chartLeftX,
      chartRightX,
      mappedCoordinates,
      svgPathData,
      yAxisTicks,
      netWindowChange,
    };
  }, [visiblePoints]);

  const highlightedCoordinate =
    chartGeometry && focusedPointIndex !== null
      ? chartGeometry.mappedCoordinates[focusedPointIndex] ?? null
      : chartGeometry
        ? chartGeometry.mappedCoordinates[
            chartGeometry.mappedCoordinates.length - 1
          ]
        : null;

  return (
    <Card className="lg:col-span-8 bg-surface-container border border-outline-variant rounded-[8px] shadow-none p-5 md:p-6 flex flex-col justify-between gap-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 md:gap-4">
        <div>
          <h2 className="font-headline type-headline-sm md:type-headline-md text-on-surface">
            {timeControlLabel} Rating Progression
          </h2>
          <p className="font-body type-body-sm text-on-surface-variant">
            {highlightedCoordinate
              ? `${formatChartAxisDate(highlightedCoordinate.snapshotDate)} · ${formatRatingNumber(highlightedCoordinate.rating)} (${formatRatingDelta(chartGeometry?.netWindowChange ?? 0)} in window)`
              : `Synchronized Chess.com ${timeControlLabel} rating history`}
          </p>
        </div>

        <Tabs
          value={selectedTimeframe}
          onValueChange={(nextRange) => {
            setSelectedTimeframe(nextRange as RatingChartTimeframe);
            setFocusedPointIndex(null);
          }}
          className="w-full sm:w-fit"
        >
          <TabsList
            aria-label="Chart timeframe"
            className="h-auto p-1 gap-1 rounded-[6px] border border-outline-variant bg-surface-container-low w-full sm:w-auto flex overflow-x-auto"
          >
            {CHART_TIMEFRAME_OPTIONS.map((option) => (
              <TabsTrigger
                key={option.value}
                value={option.value}
                className="flex-1 sm:flex-initial px-2.5 md:px-3 py-1 rounded-[4px] font-label type-label-sm whitespace-nowrap shadow-none text-on-surface-variant hover:text-on-surface data-active:bg-primary data-active:text-on-primary data-[state=active]:bg-primary data-[state=active]:text-on-primary"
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
        <div className="w-full pt-2">
          <svg
            viewBox="0 0 640 202"
            className="w-full h-44 md:h-52 overflow-visible"
            role="img"
            aria-label={`${timeControlLabel} rating progression chart`}
          >
            {chartGeometry.yAxisTicks.map((tick) => (
              <g key={tick.yCoordinate}>
                <line
                  x1={chartGeometry.chartLeftX}
                  y1={tick.yCoordinate}
                  x2={chartGeometry.chartRightX}
                  y2={tick.yCoordinate}
                  stroke="#E5E6DF"
                  strokeWidth="1"
                />
                <text
                  x="0"
                  y={tick.yCoordinate + 4}
                  fill="#58605C"
                  fontFamily="var(--font-mono)"
                  fontSize="11"
                >
                  {formatRatingNumber(tick.tickRating)}
                </text>
              </g>
            ))}

            <path
              d={chartGeometry.svgPathData}
              fill="none"
              stroke="#173D32"
              strokeWidth="2.5"
              strokeLinejoin="round"
              strokeLinecap="round"
            />

            {chartGeometry.mappedCoordinates.map((coordinate, index) => {
              const isLatestPoint =
                index === chartGeometry.mappedCoordinates.length - 1;
              const isActivePoint =
                focusedPointIndex === index ||
                (focusedPointIndex === null && isLatestPoint);

              return (
                <circle
                  key={`${coordinate.snapshotDate}-${index}`}
                  cx={coordinate.xPosition}
                  cy={coordinate.yPosition}
                  r={isActivePoint ? 4.5 : 3}
                  fill={isActivePoint ? "#B99A56" : "#FFFFFF"}
                  stroke="#173D32"
                  strokeWidth={isActivePoint ? 2 : 1.5}
                  className="cursor-pointer transition-all duration-state-change"
                  onMouseEnter={() => setFocusedPointIndex(index)}
                  onMouseLeave={() => setFocusedPointIndex(null)}
                >
                  <title>
                    {`${formatChartAxisDate(coordinate.snapshotDate)}: ${formatRatingNumber(coordinate.rating)}`}
                  </title>
                </circle>
              );
            })}

            <text
              x={chartGeometry.chartLeftX}
              y="196"
              fill="#58605C"
              fontFamily="var(--font-mono)"
              fontSize="11"
            >
              {formatChartAxisDate(
                chartGeometry.mappedCoordinates[0].snapshotDate
              )}
            </text>

            {chartGeometry.mappedCoordinates.length > 2 ? (
              <text
                x="325"
                y="196"
                textAnchor="middle"
                fill="#58605C"
                fontFamily="var(--font-mono)"
                fontSize="11"
              >
                {formatChartAxisDate(
                  chartGeometry.mappedCoordinates[
                    Math.floor(chartGeometry.mappedCoordinates.length / 2)
                  ].snapshotDate
                )}
              </text>
            ) : null}

            <text
              x={chartGeometry.chartRightX}
              y="196"
              textAnchor="end"
              fill="#58605C"
              fontFamily="var(--font-mono)"
              fontSize="11"
            >
              {formatChartAxisDate(
                chartGeometry.mappedCoordinates[
                  chartGeometry.mappedCoordinates.length - 1
                ].snapshotDate
              )}
            </text>
          </svg>
        </div>
      )}
    </Card>
  );
}
