import { readFileSync, statSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { afterEach, describe, expect, it } from "vitest";
import { getApplicationMetadataBaseUrl } from "@/lib/config/environment";
import {
  createPageSocialMetadata,
  DEFAULT_OPEN_GRAPH_IMAGE,
  DEFAULT_TWITTER_IMAGE,
  formatSocialShareTitle,
  NO_INDEX_ROBOTS_METADATA,
  SITE_APPLICATION_NAME,
  SITE_LOCALE,
  SOCIAL_SHARE_IMAGE_ALT,
} from "@/lib/seo/siteMetadata";

const ORIGINAL_NEXT_PUBLIC_APP_URL = process.env.NEXT_PUBLIC_APP_URL;
const ORIGINAL_VERCEL_PROJECT_PRODUCTION_URL =
  process.env.VERCEL_PROJECT_PRODUCTION_URL;
const ORIGINAL_VERCEL_URL = process.env.VERCEL_URL;

function restoreUrlEnvironmentVariables() {
  if (ORIGINAL_NEXT_PUBLIC_APP_URL === undefined) {
    delete process.env.NEXT_PUBLIC_APP_URL;
  } else {
    process.env.NEXT_PUBLIC_APP_URL = ORIGINAL_NEXT_PUBLIC_APP_URL;
  }

  if (ORIGINAL_VERCEL_PROJECT_PRODUCTION_URL === undefined) {
    delete process.env.VERCEL_PROJECT_PRODUCTION_URL;
  } else {
    process.env.VERCEL_PROJECT_PRODUCTION_URL =
      ORIGINAL_VERCEL_PROJECT_PRODUCTION_URL;
  }

  if (ORIGINAL_VERCEL_URL === undefined) {
    delete process.env.VERCEL_URL;
  } else {
    process.env.VERCEL_URL = ORIGINAL_VERCEL_URL;
  }
}

describe("Social sharing image and Open Graph metadata", () => {
  afterEach(() => {
    restoreUrlEnvironmentVariables();
  });

  it("verifies public/images/og-chess232.jpg is 1200x630 JPEG under 300 KB with descriptive alt text", async () => {
    const openGraphImagePath = path.resolve(
      process.cwd(),
      "public",
      "images",
      "og-chess232.jpg"
    );

    const imageMetadata = await sharp(openGraphImagePath).metadata();
    const imageFileStats = statSync(openGraphImagePath);

    expect(imageMetadata.width).toBe(1200);
    expect(imageMetadata.height).toBe(630);
    expect(imageMetadata.format).toBe("jpeg");
    expect(imageFileStats.size).toBeGreaterThan(10_000);
    expect(imageFileStats.size).toBeLessThan(300_000);
    expect(SOCIAL_SHARE_IMAGE_ALT).toContain("Chess232");
  });

  it("resolves metadataBase with priority NEXT_PUBLIC_APP_URL -> VERCEL_PROJECT_PRODUCTION_URL -> VERCEL_URL -> localhost", () => {
    process.env.NEXT_PUBLIC_APP_URL = "https://chess232.com/extra-path";
    process.env.VERCEL_PROJECT_PRODUCTION_URL = "chess232.vercel.app";
    process.env.VERCEL_URL = "chess232-preview-123.vercel.app";
    expect(getApplicationMetadataBaseUrl().origin).toBe("https://chess232.com");

    delete process.env.NEXT_PUBLIC_APP_URL;
    expect(getApplicationMetadataBaseUrl().origin).toBe(
      "https://chess232.vercel.app"
    );

    delete process.env.VERCEL_PROJECT_PRODUCTION_URL;
    expect(getApplicationMetadataBaseUrl().origin).toBe(
      "https://chess232-preview-123.vercel.app"
    );

    delete process.env.VERCEL_URL;
    expect(getApplicationMetadataBaseUrl().origin).toBe(
      "http://localhost:3000"
    );
  });

  it("ignores malformed NEXT_PUBLIC_APP_URL and falls back cleanly", () => {
    process.env.NEXT_PUBLIC_APP_URL = "not a valid ::: url";
    process.env.VERCEL_PROJECT_PRODUCTION_URL = "chess232-app.vercel.app";

    expect(getApplicationMetadataBaseUrl().origin).toBe(
      "https://chess232-app.vercel.app"
    );
  });

  it("builds consistent Open Graph, Twitter Card, and canonical metadata without dropping brand fields", () => {
    const leaderboardMetadata = createPageSocialMetadata({
      title: "National Rankings",
      description: "Community-verified Sierra Leone chess rankings.",
      canonicalPath: "/leaderboard",
    });

    expect(leaderboardMetadata.title).toBe("National Rankings");
    expect(leaderboardMetadata.alternates).toEqual({
      canonical: "/leaderboard",
    });
    expect(leaderboardMetadata.openGraph).toMatchObject({
      title: "National Rankings — Chess232",
      description: "Community-verified Sierra Leone chess rankings.",
      url: "/leaderboard",
      siteName: SITE_APPLICATION_NAME,
      locale: SITE_LOCALE,
      type: "website",
      images: [DEFAULT_OPEN_GRAPH_IMAGE],
    });
    expect(leaderboardMetadata.twitter).toMatchObject({
      card: "summary_large_image",
      title: "National Rankings — Chess232",
      description: "Community-verified Sierra Leone chess rankings.",
      images: [DEFAULT_TWITTER_IMAGE],
    });

    const profileMetadata = createPageSocialMetadata({
      title: "Ansu Kamara (@AnsuSL_232)",
      description: "Ansu Kamara on Chess232 — Rapid 2148 (#1 Sierra Leone).",
      canonicalPath: "/players/ansusl_232",
      openGraphType: "profile",
      robots: NO_INDEX_ROBOTS_METADATA,
    });

    expect(profileMetadata.openGraph).toMatchObject({
      type: "profile",
      url: "/players/ansusl_232",
    });
    expect(profileMetadata.robots).toEqual({ index: false, follow: false });
    expect(formatSocialShareTitle("Chess232 — Custom")).toBe(
      "Chess232 — Custom"
    );
  });

  it("keeps leaderboard metadata aligned with independent community positioning", () => {
    const leaderboardPageSource = readFileSync(
      path.resolve(process.cwd(), "app", "leaderboard", "page.tsx"),
      "utf8"
    );

    expect(leaderboardPageSource).not.toMatch(/Official Sierra Leone/i);
    expect(leaderboardPageSource).toContain("Community-verified Sierra Leone");
  });
});
