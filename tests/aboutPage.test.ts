import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  ABOUT_COMMUNITY_CHARTER_ARTICLES,
  ABOUT_FREQUENTLY_ASKED_QUESTIONS,
  ABOUT_SECTION_JUMP_LINKS,
  ABOUT_TIME_CONTROL_LADDERS,
  ABOUT_WORKFLOW_STEPS,
  buildAboutCommunityDossierMetrics,
} from "@/features/about/components/aboutPageContent";
import { DEFAULT_HERO_COMMUNITY_STATISTICS } from "@/features/home/components/heroStatisticCards";
import { CHESS_TIME_CONTROLS } from "@/types/chess";
import type { CommunityStatisticsSummary } from "@/types/leaderboard";

describe("AboutPage editorial content, anchors, and CSS contract", () => {
  it("formats sample community statistics into four dossier metrics", () => {
    const dossierMetrics = buildAboutCommunityDossierMetrics(
      DEFAULT_HERO_COMMUNITY_STATISTICS
    );

    expect(dossierMetrics).toHaveLength(4);
    expect(dossierMetrics[0]).toMatchObject({
      identifier: "verified-players",
      formattedValue: "8",
      caption: "Community preview",
    });
    expect(dossierMetrics[1]).toMatchObject({
      identifier: "top-rapid-rating",
      formattedValue: "2,148",
      caption: "@AnsuSL_232",
      isHighlighted: true,
    });
    expect(dossierMetrics[2]).toMatchObject({
      identifier: "games-tracked",
      formattedValue: "7,534",
    });
    expect(dossierMetrics[3]).toMatchObject({
      identifier: "active-thirty-days",
      formattedValue: "8",
      caption: "Preview activity",
    });
  });

  it("handles live community statistics with unrated rapid standings cleanly", () => {
    const liveCommunityStatistics: CommunityStatisticsSummary = {
      registeredPlayersCount: 54,
      highestRapidRating: null,
      highestRapidHolderUsername: null,
      totalGamesTrackedCount: 21400,
      activePlayersThirtyDaysCount: 28,
      lastSyncedAt: "2026-12-01T12:00:00.000Z",
      isSampleData: false,
    };

    const dossierMetrics = buildAboutCommunityDossierMetrics(
      liveCommunityStatistics
    );

    expect(dossierMetrics[0]).toMatchObject({
      formattedValue: "54",
      caption: "Local & diaspora",
    });
    expect(dossierMetrics[1]).toMatchObject({
      formattedValue: "Unrated",
      caption: "Awaiting rated games",
    });
    expect(dossierMetrics[3]).toMatchObject({
      formattedValue: "28",
      caption: "Completed rated games",
    });
  });

  it("covers all three Chess.com time controls with valid leaderboard destinations", () => {
    const ladderTimeControls = ABOUT_TIME_CONTROL_LADDERS.map(
      (timeControlLadder) => timeControlLadder.timeControl
    );

    expect(ladderTimeControls).toEqual([...CHESS_TIME_CONTROLS]);

    for (const timeControlLadder of ABOUT_TIME_CONTROL_LADDERS) {
      expect(timeControlLadder.href).toBe(
        `/leaderboard?timeControl=${timeControlLadder.timeControl}`
      );
    }
  });

  it("preserves every jump-link section anchor including #guidelines used by the footer", () => {
    const sectionComponentPaths = [
      "features/about/components/AboutManifestoBand.tsx",
      "features/about/components/AboutWorkflowSection.tsx",
      "features/about/components/AboutRankingsSection.tsx",
      "features/about/components/AboutGuidelinesAndFaqSection.tsx",
    ];

    const combinedSectionSources = sectionComponentPaths
      .map((relativeFilePath) =>
        readFileSync(path.resolve(process.cwd(), relativeFilePath), "utf8")
      )
      .join("\n");

    expect(ABOUT_WORKFLOW_STEPS).toHaveLength(4);
    expect(ABOUT_COMMUNITY_CHARTER_ARTICLES).toHaveLength(4);
    expect(ABOUT_FREQUENTLY_ASKED_QUESTIONS.length).toBeGreaterThanOrEqual(3);

    for (const jumpLinkItem of ABOUT_SECTION_JUMP_LINKS) {
      const targetAnchorIdentifier = jumpLinkItem.href.replace(/^#/, "");
      expect(combinedSectionSources).toContain(
        `id="${targetAnchorIdentifier}"`
      );
    }

    expect(combinedSectionSources).toContain('id="guidelines"');
  });

  it("uses native non-exclusive details accordions without headings inside summary", () => {
    const guidelinesComponentPath = path.resolve(
      process.cwd(),
      "features/about/components/AboutGuidelinesAndFaqSection.tsx"
    );
    const guidelinesSource = readFileSync(guidelinesComponentPath, "utf8");

    expect(guidelinesSource).toContain("<details");
    expect(guidelinesSource).toContain("<summary");
    expect(guidelinesSource).not.toMatch(/<summary[^>]*>[\s\S]*?<h[1-6]/i);
    expect(guidelinesSource).not.toMatch(/<details[^>]*\sname=/);
  });

  it("enforces modern responsive CSS, subgrid, disclosure transitions, and accessibility rules", () => {
    const aboutStylesheetPath = path.resolve(
      process.cwd(),
      "features/about/components/AboutPage.css"
    );
    const aboutStylesheetContent = readFileSync(aboutStylesheetPath, "utf8");

    expect(aboutStylesheetContent).toContain("overflow-x: clip");
    expect(aboutStylesheetContent).toContain("grid-template-rows: subgrid");
    expect(aboutStylesheetContent).toContain(
      "container: about-dossier / inline-size"
    );
    expect(aboutStylesheetContent).toContain(
      "container: about-closing / inline-size"
    );
    expect(aboutStylesheetContent).toContain("::details-content");
    expect(aboutStylesheetContent).toContain(
      "interpolate-size: allow-keywords"
    );
    expect(aboutStylesheetContent).toContain(
      "@media (prefers-reduced-motion: no-preference)"
    );
    expect(aboutStylesheetContent).toContain("@media (forced-colors: active)");
  });

  it("keeps AboutClosingCallout heading-led with valid CTAs and container-responsive layout", () => {
    const closingCalloutComponentPath = path.resolve(
      process.cwd(),
      "features/about/components/AboutClosingCallout.tsx"
    );
    const closingCalloutSource = readFileSync(
      closingCalloutComponentPath,
      "utf8"
    );
    const aboutStylesheetPath = path.resolve(
      process.cwd(),
      "features/about/components/AboutPage.css"
    );
    const aboutStylesheetContent = readFileSync(aboutStylesheetPath, "utf8");

    expect(closingCalloutSource).toContain(
      'aria-labelledby="about-closing-callout-heading"'
    );
    expect(closingCalloutSource).toContain('href="/join"');
    expect(closingCalloutSource).toContain('href="/leaderboard"');
    expect(closingCalloutSource).not.toContain("about-closing-badge");
    expect(closingCalloutSource).not.toContain("about-closing-accent-bar");
    expect(aboutStylesheetContent).not.toContain(".about-closing-badge");
    expect(aboutStylesheetContent).not.toContain(".about-closing-accent-bar");
    expect(aboutStylesheetContent).toContain(
      "@container about-closing (inline-size >= 57rem)"
    );
    expect(aboutStylesheetContent).toContain(
      "grid-template-columns: minmax(0, 1fr) auto"
    );
  });

  it("keeps AboutWorkflowSection heading-led with semantic list/code markup and aligned container-responsive cards", () => {
    const workflowSectionComponentPath = path.resolve(
      process.cwd(),
      "features/about/components/AboutWorkflowSection.tsx"
    );
    const workflowSectionSource = readFileSync(
      workflowSectionComponentPath,
      "utf8"
    );
    const aboutStylesheetPath = path.resolve(
      process.cwd(),
      "features/about/components/AboutPage.css"
    );
    const aboutStylesheetContent = readFileSync(aboutStylesheetPath, "utf8");

    expect(workflowSectionSource).toContain('id="how-it-works"');
    expect(workflowSectionSource).toContain(
      'aria-labelledby="about-workflow-heading"'
    );
    expect(workflowSectionSource).not.toContain("about-section-kicker");
    expect(workflowSectionSource).toContain('<ol role="list"');
    expect(workflowSectionSource).toContain(
      '<code className="about-verification-code-token">'
    );
    expect(workflowSectionSource).not.toContain(
      'aria-label="Example verification code format CHESS232-8K4M2P"'
    );
    expect(aboutStylesheetContent).toContain(
      "container: about-workflow / inline-size"
    );
    expect(aboutStylesheetContent).toContain(
      "@container about-workflow (inline-size >= 38rem)"
    );
    expect(aboutStylesheetContent).toContain(
      "@container about-workflow (inline-size >= 67rem)"
    );
    expect(aboutStylesheetContent).not.toContain(".about-workflow-card:hover");
  });
});
