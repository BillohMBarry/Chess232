import type { Metadata } from "next";

export const SITE_APPLICATION_NAME = "Chess232";
export const SITE_DEFAULT_TITLE = "Chess232 — The Home of Sierra Leone Chess";
export const SITE_TITLE_TEMPLATE = "%s — Chess232";
export const SITE_DEFAULT_DESCRIPTION =
  "Discover Sierra Leone's chess players, track national Rapid, Blitz, and Bullet rankings synchronized from Chess.com, and explore verified player profiles.";
export const SITE_LOCALE = "en_US";
export const SITE_THEME_COLOR = "#173D32";
export const SOCIAL_SHARE_IMAGE_PATH = "/images/og-chess232.jpg";
export const SOCIAL_SHARE_IMAGE_ALT =
  "Chess232 — The Home of Sierra Leone Chess, featuring a carved dark walnut wooden chess knight on a forest green and cream tournament chessboard.";

export const DEFAULT_OPEN_GRAPH_IMAGE = {
  url: SOCIAL_SHARE_IMAGE_PATH,
  width: 1200,
  height: 630,
  alt: SOCIAL_SHARE_IMAGE_ALT,
  type: "image/jpeg",
};

export const DEFAULT_TWITTER_IMAGE = {
  url: SOCIAL_SHARE_IMAGE_PATH,
  alt: SOCIAL_SHARE_IMAGE_ALT,
};

export const NO_INDEX_ROBOTS_METADATA: NonNullable<Metadata["robots"]> = {
  index: false,
  follow: false,
};

export interface PageSocialMetadataOptions {
  title: string;
  description: string;
  canonicalPath: string;
  openGraphType?: "website" | "profile";
  robots?: Metadata["robots"];
}

export function formatSocialShareTitle(pageTitle: string): string {
  const trimmedPageTitle = pageTitle.trim();
  if (trimmedPageTitle.length === 0) {
    return SITE_DEFAULT_TITLE;
  }

  if (trimmedPageTitle.includes(SITE_APPLICATION_NAME)) {
    return trimmedPageTitle;
  }

  return `${trimmedPageTitle} — ${SITE_APPLICATION_NAME}`;
}

export function createPageSocialMetadata(
  options: PageSocialMetadataOptions
): Metadata {
  const formattedSocialTitle = formatSocialShareTitle(options.title);
  const openGraphType = options.openGraphType ?? "website";

  return {
    title: options.title,
    description: options.description,
    alternates: {
      canonical: options.canonicalPath,
    },
    openGraph: {
      title: formattedSocialTitle,
      description: options.description,
      url: options.canonicalPath,
      siteName: SITE_APPLICATION_NAME,
      locale: SITE_LOCALE,
      type: openGraphType,
      images: [DEFAULT_OPEN_GRAPH_IMAGE],
    },
    twitter: {
      card: "summary_large_image",
      title: formattedSocialTitle,
      description: options.description,
      images: [DEFAULT_TWITTER_IMAGE],
    },
    ...(options.robots ? { robots: options.robots } : {}),
  };
}
