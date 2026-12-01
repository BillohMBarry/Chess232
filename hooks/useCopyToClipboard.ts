"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export function useCopyToClipboard(resetDelayMilliseconds = 2000) {
  const [hasCopiedText, setHasCopiedText] = useState(false);
  const resetTimerReference = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (resetTimerReference.current) {
        clearTimeout(resetTimerReference.current);
      }
    };
  }, []);

  const copyTextToClipboard = useCallback(
    async (textToCopy: string): Promise<boolean> => {
      if (typeof navigator === "undefined" || !navigator.clipboard) {
        return false;
      }

      try {
        await navigator.clipboard.writeText(textToCopy);
        setHasCopiedText(true);

        if (resetTimerReference.current) {
          clearTimeout(resetTimerReference.current);
        }

        resetTimerReference.current = setTimeout(() => {
          setHasCopiedText(false);
        }, resetDelayMilliseconds);

        return true;
      } catch {
        setHasCopiedText(false);
        return false;
      }
    },
    [resetDelayMilliseconds]
  );

  return {
    hasCopiedText,
    copyTextToClipboard,
  };
}
