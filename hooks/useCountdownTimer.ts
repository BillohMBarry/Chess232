"use client";

import { useSyncExternalStore } from "react";
import {
  calculateRemainingSecondsFromIso,
  calculateServerClockOffsetMilliseconds,
  formatCountdownMinutesAndSeconds,
  formatIsoDurationSeconds,
} from "@/lib/verification/verificationTiming";

export interface CountdownTimerState {
  remainingSeconds: number;
  formattedTimeRemaining: string;
  isoDuration: string;
  isExpired: boolean;
}

const clockListeners = new Set<() => void>();
let currentClockSnapshotMilliseconds = Date.now();
let clockIntervalIdentifier: number | null = null;

const cachedClockOffsetsByServerIso = new Map<string, number>();

function notifyAllClockListeners(): void {
  currentClockSnapshotMilliseconds = Date.now();
  for (const listenerCallback of clockListeners) {
    listenerCallback();
  }
}

function handleDocumentVisibilityOrWindowFocus(): void {
  if (
    typeof document !== "undefined" &&
    document.visibilityState === "visible"
  ) {
    notifyAllClockListeners();
  }
}

function subscribeToSharedClock(listenerCallback: () => void): () => void {
  clockListeners.add(listenerCallback);

  if (typeof window !== "undefined") {
    const freshNowMilliseconds = Date.now();
    if (Math.abs(freshNowMilliseconds - currentClockSnapshotMilliseconds) > 250) {
      currentClockSnapshotMilliseconds = freshNowMilliseconds;
      queueMicrotask(() => {
        if (clockListeners.has(listenerCallback)) {
          listenerCallback();
        }
      });
    }

    if (clockListeners.size === 1) {
      clockIntervalIdentifier = window.setInterval(
        notifyAllClockListeners,
        1000
      );
      document.addEventListener(
        "visibilitychange",
        handleDocumentVisibilityOrWindowFocus
      );
      window.addEventListener("focus", handleDocumentVisibilityOrWindowFocus);
    }
  }

  return () => {
    clockListeners.delete(listenerCallback);
    if (clockListeners.size === 0 && clockIntervalIdentifier !== null) {
      window.clearInterval(clockIntervalIdentifier);
      clockIntervalIdentifier = null;
      if (typeof document !== "undefined") {
        document.removeEventListener(
          "visibilitychange",
          handleDocumentVisibilityOrWindowFocus
        );
      }
      if (typeof window !== "undefined") {
        window.removeEventListener(
          "focus",
          handleDocumentVisibilityOrWindowFocus
        );
      }
    }
  };
}

function getClientClockSnapshotMilliseconds(): number {
  return currentClockSnapshotMilliseconds;
}

function subscribeToStaticStore(): () => void {
  return () => {};
}

function getCachedServerClockOffsetMilliseconds(
  serverNowIsoTimestamp: string | null | undefined
): number {
  if (!serverNowIsoTimestamp) {
    return 0;
  }

  const existingOffset = cachedClockOffsetsByServerIso.get(
    serverNowIsoTimestamp
  );
  if (existingOffset !== undefined) {
    return existingOffset;
  }

  const computedOffsetMilliseconds = calculateServerClockOffsetMilliseconds(
    serverNowIsoTimestamp,
    Date.now()
  );

  if (cachedClockOffsetsByServerIso.size >= 16) {
    const oldestKey = cachedClockOffsetsByServerIso.keys().next().value;
    if (oldestKey !== undefined) {
      cachedClockOffsetsByServerIso.delete(oldestKey);
    }
  }

  cachedClockOffsetsByServerIso.set(
    serverNowIsoTimestamp,
    computedOffsetMilliseconds
  );
  return computedOffsetMilliseconds;
}

export function useServerClockOffsetMilliseconds(
  serverNowIsoTimestamp: string | null | undefined
): number {
  return useSyncExternalStore(
    subscribeToStaticStore,
    () => getCachedServerClockOffsetMilliseconds(serverNowIsoTimestamp),
    () => 0
  );
}

function subscribeToDocumentVisibility(
  listenerCallback: () => void
): () => void {
  if (typeof document === "undefined") {
    return () => {};
  }

  document.addEventListener("visibilitychange", listenerCallback);
  return () => {
    document.removeEventListener("visibilitychange", listenerCallback);
  };
}

function getClientDocumentVisibilitySnapshot(): boolean {
  if (typeof document === "undefined") {
    return true;
  }

  return document.visibilityState === "visible";
}

function getServerDocumentVisibilitySnapshot(): boolean {
  return true;
}

export function useDocumentVisibility(): boolean {
  return useSyncExternalStore(
    subscribeToDocumentVisibility,
    getClientDocumentVisibilitySnapshot,
    getServerDocumentVisibilitySnapshot
  );
}

export function useCountdownTimer(
  targetIsoTimestamp: string | null,
  serverClockOffsetMilliseconds = 0,
  initialReferenceIsoTimestamp?: string | null
): CountdownTimerState {
  const parsedServerFallbackMilliseconds = initialReferenceIsoTimestamp
    ? Date.parse(initialReferenceIsoTimestamp)
    : Number.NaN;

  const liveClockMilliseconds = useSyncExternalStore(
    targetIsoTimestamp ? subscribeToSharedClock : subscribeToStaticStore,
    getClientClockSnapshotMilliseconds,
    () =>
      Number.isNaN(parsedServerFallbackMilliseconds)
        ? 0
        : parsedServerFallbackMilliseconds
  );

  const remainingSeconds = targetIsoTimestamp
    ? calculateRemainingSecondsFromIso(
        targetIsoTimestamp,
        liveClockMilliseconds + serverClockOffsetMilliseconds
      )
    : 0;

  return {
    remainingSeconds,
    formattedTimeRemaining: formatCountdownMinutesAndSeconds(remainingSeconds),
    isoDuration: formatIsoDurationSeconds(remainingSeconds),
    isExpired: Boolean(targetIsoTimestamp) && remainingSeconds <= 0,
  };
}
