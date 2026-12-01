import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

describe("CommunityStatsStrip marquee contract", () => {
  it("uses marquee-track flex whitespace-nowrap with accessible hidden clones and no pause button", () => {
    const componentPath = path.resolve(
      process.cwd(),
      "features/home/components/CommunityStatsStrip.tsx"
    );
    const componentSource = readFileSync(componentPath, "utf8");

    expect(componentSource).toContain("marquee-track flex whitespace-nowrap");
    expect(componentSource).toContain('aria-hidden="true"');
    expect(componentSource).not.toContain("Pause community statistics marquee");
    expect(componentSource).not.toContain("Play community statistics marquee");
  });

  it("runs a seamless compositor marquee inside prefers-reduced-motion: no-preference with hover pause", () => {
    const stylesheetPath = path.resolve(
      process.cwd(),
      "features/home/components/CommunityStatsStrip.css"
    );
    const stylesheetSource = readFileSync(stylesheetPath, "utf8");

    expect(stylesheetSource).toContain("translate3d(0, 0, 0)");
    expect(stylesheetSource).toContain("translate3d(-50%, 0, 0)");
    expect(stylesheetSource).toContain(
      "@media (prefers-reduced-motion: no-preference)"
    );
    expect(stylesheetSource).toContain("animation-play-state: paused");
    expect(stylesheetSource).toContain("overflow-x: clip");
  });
});
