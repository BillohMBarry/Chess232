"use client";

import { useEffect, useRef } from "react";

interface FooterWordmarkProperties {
  brandWordmarkText: string;
}

const MINIMUM_WORDMARK_SCALE_FACTOR = 0.7;
const MAXIMUM_WORDMARK_SCALE_FACTOR = 1.3;

export function FooterWordmark({
  brandWordmarkText,
}: FooterWordmarkProperties) {
  const wordmarkContainerReference = useRef<HTMLDivElement | null>(null);
  const wordmarkTextReference = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    const wordmarkContainerElement = wordmarkContainerReference.current;
    const wordmarkTextElement = wordmarkTextReference.current;

    if (!wordmarkContainerElement || !wordmarkTextElement) {
      return;
    }

    if (
      typeof CSS !== "undefined" &&
      typeof CSS.supports === "function" &&
      CSS.supports("text-fit", "grow per-line-all")
    ) {
      return;
    }

    let isEffectActive = true;

    const updateWordmarkScaleToFitContainer = () => {
      if (!isEffectActive) {
        return;
      }

      // Reset prior scale before measuring so intrinsic width is not compounded.
      wordmarkTextElement.style.removeProperty("--footer-wordmark-fit-scale");

      // Perform all layout reads before writing style properties.
      const containerInlineWidth = wordmarkContainerElement.clientWidth;
      const intrinsicTextWidth =
        wordmarkTextElement.getBoundingClientRect().width;

      if (containerInlineWidth <= 0 || intrinsicTextWidth <= 0) {
        return;
      }

      const rawScaleFactor = containerInlineWidth / intrinsicTextWidth;
      const clampedScaleFactor = Math.min(
        MAXIMUM_WORDMARK_SCALE_FACTOR,
        Math.max(MINIMUM_WORDMARK_SCALE_FACTOR, rawScaleFactor)
      );

      wordmarkTextElement.style.setProperty(
        "--footer-wordmark-fit-scale",
        clampedScaleFactor.toFixed(4)
      );
    };

    updateWordmarkScaleToFitContainer();

    const wordmarkResizeObserver =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => {
            updateWordmarkScaleToFitContainer();
          })
        : null;

    wordmarkResizeObserver?.observe(wordmarkContainerElement);

    if (typeof document !== "undefined" && document.fonts?.ready) {
      void document.fonts.ready.then(() => {
        updateWordmarkScaleToFitContainer();
      });
    }

    return () => {
      isEffectActive = false;
      wordmarkResizeObserver?.disconnect();
    };
  }, [brandWordmarkText]);

  return (
    <div
      ref={wordmarkContainerReference}
      className="site-footer-wordmark-region"
      aria-hidden="true"
    >
      <span ref={wordmarkTextReference} className="site-footer-wordmark-text">
        {brandWordmarkText}
      </span>
    </div>
  );
}
