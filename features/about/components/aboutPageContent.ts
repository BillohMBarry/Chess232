import {
  formatChesscomHandle,
  formatIntegerCount,
  formatRatingNumber,
} from "@/lib/format/formatPlayerDisplay";
import type { ChessTimeControl } from "@/types/chess";
import type { CommunityStatisticsSummary } from "@/types/leaderboard";

export interface AboutSectionJumpLink {
  readonly identifier: string;
  readonly label: string;
  readonly href: string;
}

export interface AboutCommunityDossierMetric {
  readonly identifier: string;
  readonly label: string;
  readonly formattedValue: string;
  readonly caption: string;
  readonly isHighlighted?: boolean;
}

export interface AboutManifestoPillar {
  readonly indexLabel: string;
  readonly title: string;
  readonly description: string;
}

export interface AboutWorkflowStep {
  readonly stepNumber: string;
  readonly coordinateLabel: string;
  readonly title: string;
  readonly description: string;
  readonly badgeLabel: string;
  readonly verificationCodePreview?: string;
}

export interface AboutTimeControlLadder {
  readonly indexLabel: string;
  readonly timeControl: ChessTimeControl;
  readonly label: string;
  readonly cadenceSummary: string;
  readonly description: string;
  readonly href: string;
}

export interface AboutCharterArticle {
  readonly articleNumber: string;
  readonly iconName: "shield-check" | "user-check" | "scale" | "globe";
  readonly tone: "primary" | "accent";
  readonly title: string;
  readonly description: string;
}

export interface AboutFrequentlyAskedQuestion {
  readonly identifier: string;
  readonly question: string;
  readonly answer: string;
  readonly relatedLinkHref?: string;
  readonly relatedLinkLabel?: string;
}

export const ABOUT_SECTION_JUMP_LINKS: readonly AboutSectionJumpLink[] = [
  {
    identifier: "manifesto",
    label: "Why +232",
    href: "#manifesto",
  },
  {
    identifier: "how-it-works",
    label: "How It Works",
    href: "#how-it-works",
  },
  {
    identifier: "rankings",
    label: "Rankings",
    href: "#rankings",
  },
  {
    identifier: "guidelines",
    label: "Guidelines & FAQ",
    href: "#guidelines",
  },
] as const;

export const ABOUT_SIERRA_LEONE_REGIONS: readonly string[] = [
  "Freetown",
  "Bo",
  "Kenema",
  "Makeni",
  "Global Diaspora",
] as const;

export const ABOUT_MANIFESTO_PILLARS: readonly AboutManifestoPillar[] = [
  {
    indexLabel: "01",
    title: "Home & Diaspora on One Ladder",
    description:
      "Whether you play in Freetown, Bo, Kenema, Makeni, or abroad across Europe and North America, every verified Salone player competes side by side.",
  },
  {
    indexLabel: "02",
    title: "Play Where You Already Play",
    description:
      "No separate game server or walled garden. Keep playing rated games on Chess.com while Chess232 organizes national standings and player profiles.",
  },
  {
    indexLabel: "03",
    title: "Transparent Public Telemetry",
    description:
      "Every rating, seven-day delta, and leaderboard refresh is grounded in Chess.com's official Published Data API with clear synchronization timestamps.",
  },
] as const;

export const ABOUT_WORKFLOW_STEPS: readonly AboutWorkflowStep[] = [
  {
    stepNumber: "01",
    coordinateLabel: "E2 · E4",
    title: "Play on Chess.com",
    description:
      "Compete in standard rated Rapid, Blitz, and Bullet games on Chess.com. Your existing match history and ratings do all the work.",
    badgeLabel: "Rapid · Blitz · Bullet",
  },
  {
    stepNumber: "02",
    coordinateLabel: "D2 · D4",
    title: "Verify Your Handle",
    description:
      "Claim your username by placing a temporary code in your Chess.com Location field for a quick one-time ownership check.",
    badgeLabel: "Location check",
    verificationCodePreview: "CHESS232-8K4M2P",
  },
  {
    stepNumber: "03",
    coordinateLabel: "G1 · F3",
    title: "Automated PubAPI Sync",
    description:
      "Chess232 queries Chess.com's read-only Published Data API serially on a recurring schedule—never asking for your Chess.com password.",
    badgeLabel: "Read-only · No credentials",
  },
  {
    stepNumber: "04",
    coordinateLabel: "E1 · G1",
    title: "Track National Standing",
    description:
      "Your verified profile appears across Sierra Leone's time-control leaderboards with seven-day rating movement and progression charts.",
    badgeLabel: "Live ranks · 7d deltas",
  },
] as const;

export const ABOUT_TIME_CONTROL_LADDERS: readonly AboutTimeControlLadder[] = [
  {
    indexLabel: "01",
    timeControl: "rapid",
    label: "Rapid",
    cadenceSummary: "10 min+ formats",
    description:
      "The primary national benchmark for classical calculation, endgame technique, and tournament-style preparation.",
    href: "/leaderboard?timeControl=rapid",
  },
  {
    indexLabel: "02",
    timeControl: "blitz",
    label: "Blitz",
    cadenceSummary: "3 to 5 min formats",
    description:
      "Fast-paced tactical sharpness where intuition, opening preparation, and clock discipline decide the board.",
    href: "/leaderboard?timeControl=blitz",
  },
  {
    indexLabel: "03",
    timeControl: "bullet",
    label: "Bullet",
    cadenceSummary: "1 to 2 min formats",
    description:
      "High-velocity chess tracking Sierra Leone's quickest premovers and pattern-recognition specialists.",
    href: "/leaderboard?timeControl=bullet",
  },
] as const;

export const ABOUT_COMMUNITY_CHARTER_ARTICLES: readonly AboutCharterArticle[] =
  [
    {
      articleNumber: "Article 01",
      iconName: "shield-check",
      tone: "primary",
      title: "Verified Account Ownership",
      description:
        "Every player confirms ownership of their Chess.com handle using a temporary verification code placed in their Chess.com Location field.",
    },
    {
      articleNumber: "Article 02",
      iconName: "user-check",
      tone: "primary",
      title: "One Player, One Active Handle",
      description:
        "Each person may claim only one active Chess.com account on Chess232 so national positions reflect unique competitors accurately.",
    },
    {
      articleNumber: "Article 03",
      iconName: "scale",
      tone: "accent",
      title: "Fair Play Eligibility",
      description:
        "Accounts closed by Chess.com for fair play violations are ineligible for the national leaderboard and removed from standings.",
    },
    {
      articleNumber: "Article 04",
      iconName: "globe",
      tone: "accent",
      title: "Home & Global Diaspora Welcome",
      description:
        "Both players residing in Sierra Leone and Sierra Leoneans across the worldwide diaspora are welcome to represent Salone Chess.",
    },
  ] as const;

export const ABOUT_FREQUENTLY_ASKED_QUESTIONS: readonly AboutFrequentlyAskedQuestion[] =
  [
    {
      identifier: "remove-verification-code",
      question:
        "Can I remove the verification code from my Chess.com Location field after verifying?",
      answer:
        "Yes. Once Chess232 confirms your handle ownership and publishes your profile, you can immediately change your Chess.com Location field back to whatever you prefer.",
    },
    {
      identifier: "sync-cadence-delay",
      question:
        "Why hasn't a game I just finished on Chess.com appeared on Chess232 yet?",
      answer:
        "Chess.com periodically caches public Published Data API responses, and Chess232 syncs accounts serially to respect rate limits. Every leaderboard displays a clear Last synced timestamp, and verified members can also trigger a manual refresh from their account page.",
      relatedLinkHref: "/account",
      relatedLinkLabel: "Manage your sync settings",
    },
    {
      identifier: "chesscom-credentials-safety",
      question: "Does Chess232 ever ask for my Chess.com password?",
      answer:
        "Never. Chess232 only reads publicly available profile, rating, and game archive endpoints from Chess.com's Published Data API. Your Chess.com credentials remain strictly with Chess.com.",
    },
    // {
    //   identifier: "upcoming-tournaments-roadmap",
    //   question:
    //     "Will Chess232 host Sierra Leone tournaments and monthly player awards?",
    //   answer:
    //     "Yes. Community online arenas, Swiss championships, and Players of the Month honors (Highest Rated, Most Improved, Most Active, Best Winning Streak, and Rising Player) are planned for Phase 2—and verifying your handle now qualifies you automatically.",
    //   relatedLinkHref: "/tournaments",
    //   relatedLinkLabel: "Explore Phase 2 Tournaments",
    // },
  ] as const;

export function buildAboutCommunityDossierMetrics(
  communityStatistics: CommunityStatisticsSummary
): AboutCommunityDossierMetric[] {
  const registeredPlayersCaption = communityStatistics.isSampleData
    ? "Community preview"
    : "Local & diaspora";

  const topRapidCaption = communityStatistics.highestRapidHolderUsername
    ? formatChesscomHandle(communityStatistics.highestRapidHolderUsername)
    : "Awaiting rated games";

  const activePlayersCaption = communityStatistics.isSampleData
    ? "Preview activity"
    : "Completed rated games";

  return [
    {
      identifier: "verified-players",
      label: "Verified Players",
      formattedValue: formatIntegerCount(
        communityStatistics.registeredPlayersCount
      ),
      caption: registeredPlayersCaption,
    },
    {
      identifier: "top-rapid-rating",
      label: "Top Rapid Elo",
      formattedValue: formatRatingNumber(
        communityStatistics.highestRapidRating
      ),
      caption: topRapidCaption,
      isHighlighted: true,
    },
    {
      identifier: "games-tracked",
      label: "Games Tracked",
      formattedValue: formatIntegerCount(
        communityStatistics.totalGamesTrackedCount
      ),
      caption: "Via Chess.com PubAPI",
    },
    {
      identifier: "active-thirty-days",
      label: "Active (30 Days)",
      formattedValue: formatIntegerCount(
        communityStatistics.activePlayersThirtyDaysCount
      ),
      caption: activePlayersCaption,
    },
  ];
}
