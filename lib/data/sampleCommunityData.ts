import type { ChessTimeControl, PlayerRegionType } from "@/types/chess";
import type {
  CommunityStatisticsSummary,
  LeaderboardEntry,
  LeaderboardQueryFilters,
  PaginatedLeaderboardResult,
} from "@/types/leaderboard";
import type {
  ImportedChessGame,
  PlayerIdentity,
  PlayerProfileData,
  PlayerTimeControlRating,
  RatingHistoryPoint,
} from "@/types/player";

interface SamplePlayerSeed {
  playerId: number;
  fullName: string;
  chesscomDisplayUsername: string;
  city: string;
  regionType: PlayerRegionType;
  joinedIso: string;
  rapid: { rating: number; peak: number; delta: number; wins: number; draws: number; losses: number; streak: number };
  blitz: { rating: number; peak: number; delta: number; wins: number; draws: number; losses: number; streak: number };
  bullet: { rating: number; peak: number; delta: number; wins: number; draws: number; losses: number; streak: number };
}

const SAMPLE_SYNC_TIMESTAMP_ISO = "2026-11-29T17:36:00.000Z";

const SAMPLE_PLAYER_SEEDS: SamplePlayerSeed[] = [
  {
    playerId: 1,
    fullName: "Ansumana Kamara",
    chesscomDisplayUsername: "AnsuSL_232",
    city: "Freetown",
    regionType: "sierra_leone",
    joinedIso: "2024-03-14T10:00:00.000Z",
    rapid: { rating: 2148, peak: 2162, delta: 18, wins: 265, draws: 38, losses: 109, streak: 4 },
    blitz: { rating: 2084, peak: 2105, delta: 12, wins: 410, draws: 62, losses: 212, streak: 3 },
    bullet: { rating: 1995, peak: 2018, delta: -6, wins: 119, draws: 18, losses: 55, streak: 0 },
  },
  {
    playerId: 2,
    fullName: "Fatmata Sesay",
    chesscomDisplayUsername: "FatmataChess",
    city: "Bo",
    regionType: "sierra_leone",
    joinedIso: "2024-05-02T14:30:00.000Z",
    rapid: { rating: 2076, peak: 2088, delta: 24, wins: 215, draws: 34, losses: 99, streak: 5 },
    blitz: { rating: 1998, peak: 2014, delta: 9, wins: 288, draws: 41, losses: 162, streak: 2 },
    bullet: { rating: 1920, peak: 1945, delta: 14, wins: 142, draws: 14, losses: 89, streak: 3 },
  },
  {
    playerId: 3,
    fullName: "Ibrahim Koroma",
    chesscomDisplayUsername: "IKoroma_SL",
    city: "London",
    regionType: "diaspora",
    joinedIso: "2024-01-20T09:15:00.000Z",
    rapid: { rating: 2019, peak: 2046, delta: -7, wins: 312, draws: 48, losses: 169, streak: 0 },
    blitz: { rating: 2042, peak: 2068, delta: 16, wins: 384, draws: 55, losses: 204, streak: 4 },
    bullet: { rating: 1962, peak: 1988, delta: 8, wins: 230, draws: 21, losses: 141, streak: 2 },
  },
  {
    playerId: 4,
    fullName: "Mohamed Conteh",
    chesscomDisplayUsername: "MConteh99",
    city: "Kenema",
    regionType: "sierra_leone",
    joinedIso: "2024-07-11T16:45:00.000Z",
    rapid: { rating: 1964, peak: 1978, delta: 11, wins: 161, draws: 29, losses: 94, streak: 2 },
    blitz: { rating: 1915, peak: 1930, delta: -4, wins: 214, draws: 26, losses: 140, streak: 0 },
    bullet: { rating: 1838, peak: 1860, delta: 6, wins: 98, draws: 11, losses: 76, streak: 1 },
  },
  {
    playerId: 5,
    fullName: "Zainab Bangura",
    chesscomDisplayUsername: "ZainabB_232",
    city: "Washington",
    regionType: "diaspora",
    joinedIso: "2024-08-19T11:20:00.000Z",
    rapid: { rating: 1912, peak: 1924, delta: 6, wins: 108, draws: 22, losses: 66, streak: 3 },
    blitz: { rating: 1864, peak: 1882, delta: 15, wins: 154, draws: 18, losses: 102, streak: 3 },
    bullet: { rating: 1790, peak: 1810, delta: -3, wins: 82, draws: 9, losses: 64, streak: 0 },
  },
  {
    playerId: 6,
    fullName: "Sorie Turay",
    chesscomDisplayUsername: "SorieT_Freetown",
    city: "Freetown",
    regionType: "sierra_leone",
    joinedIso: "2024-04-06T08:00:00.000Z",
    rapid: { rating: 1845, peak: 1870, delta: -12, wins: 170, draws: 31, losses: 117, streak: 0 },
    blitz: { rating: 1892, peak: 1910, delta: 7, wins: 245, draws: 30, losses: 175, streak: 2 },
    bullet: { rating: 1815, peak: 1840, delta: 10, wins: 132, draws: 15, losses: 99, streak: 2 },
  },
  {
    playerId: 7,
    fullName: "Aminata Kargbo",
    chesscomDisplayUsername: "AmiKargbo",
    city: "Makeni",
    regionType: "sierra_leone",
    joinedIso: "2024-09-25T13:10:00.000Z",
    rapid: { rating: 1792, peak: 1804, delta: 15, wins: 111, draws: 19, losses: 80, streak: 3 },
    blitz: { rating: 1738, peak: 1752, delta: 11, wins: 129, draws: 22, losses: 95, streak: 2 },
    bullet: { rating: 1684, peak: 1702, delta: 4, wins: 74, draws: 8, losses: 60, streak: 1 },
  },
  {
    playerId: 8,
    fullName: "Brima Jalloh",
    chesscomDisplayUsername: "BrimaJ_SL",
    city: "Toronto",
    regionType: "diaspora",
    joinedIso: "2024-10-08T18:00:00.000Z",
    rapid: { rating: 1754, peak: 1768, delta: 4, wins: 84, draws: 16, losses: 64, streak: 1 },
    blitz: { rating: 1785, peak: 1802, delta: 9, wins: 112, draws: 14, losses: 88, streak: 2 },
    bullet: { rating: 1726, peak: 1744, delta: -5, wins: 68, draws: 7, losses: 59, streak: 0 },
  },
];

function buildRankedEntriesForTimeControl(
  timeControl: ChessTimeControl
): LeaderboardEntry[] {
  const sortedSeeds = [...SAMPLE_PLAYER_SEEDS].sort((firstSeed, secondSeed) => {
    const firstRating = firstSeed[timeControl].rating;
    const secondRating = secondSeed[timeControl].rating;
    return secondRating - firstRating;
  });

  return sortedSeeds.map((seed, rankIndex) => {
    const ratingStats = seed[timeControl];
    const totalGamesCount =
      ratingStats.wins + ratingStats.draws + ratingStats.losses;
    const winPercentage =
      totalGamesCount > 0
        ? Number(((ratingStats.wins / totalGamesCount) * 100).toFixed(1))
        : 0;

    return {
      playerId: seed.playerId,
      nationalRank: rankIndex + 1,
      fullName: seed.fullName,
      chesscomUsername: seed.chesscomDisplayUsername.toLowerCase(),
      chesscomDisplayUsername: seed.chesscomDisplayUsername,
      city: seed.city,
      regionType: seed.regionType,
      avatarUrl: null,
      chesscomTitle: null,
      timeControl,
      currentRating: ratingStats.rating,
      ratingChangeSevenDays: ratingStats.delta,
      totalGamesCount,
      winPercentage,
    };
  });
}

function buildSampleRatingHistory(
  currentRating: number,
  recentDelta: number
): RatingHistoryPoint[] {
  const baselineOffsets = [-56, -42, -48, -32, -24, -18, -10, -4, 0];
  const dayOffsets = [90, 75, 60, 45, 30, 21, 14, 7, 0];
  const anchorTimestampMs = new Date("2026-11-29T12:00:00.000Z").getTime();

  return dayOffsets.map((daysBack, index) => {
    const pointDate = new Date(
      anchorTimestampMs - daysBack * 24 * 60 * 60 * 1000
    )
      .toISOString()
      .slice(0, 10);
    const computedOffset =
      daysBack === 7
        ? -recentDelta
        : daysBack === 0
          ? 0
          : baselineOffsets[index];

    return {
      snapshotDate: pointDate,
      rating: Math.max(800, currentRating + computedOffset),
    };
  });
}

export function getSampleCommunityStatistics(): CommunityStatisticsSummary {
  return {
    registeredPlayersCount: SAMPLE_PLAYER_SEEDS.length,
    highestRapidRating: 2148,
    highestRapidHolderUsername: "AnsuSL_232",
    totalGamesTrackedCount: SAMPLE_PLAYER_SEEDS.reduce(
      (runningTotal, seed) =>
        runningTotal +
        seed.rapid.wins +
        seed.rapid.draws +
        seed.rapid.losses +
        seed.blitz.wins +
        seed.blitz.draws +
        seed.blitz.losses +
        seed.bullet.wins +
        seed.bullet.draws +
        seed.bullet.losses,
      0
    ),
    activePlayersThirtyDaysCount: SAMPLE_PLAYER_SEEDS.length,
    lastSyncedAt: SAMPLE_SYNC_TIMESTAMP_ISO,
    isSampleData: true,
  };
}

export function getSampleFeaturedLeaderboard(
  timeControl: ChessTimeControl,
  limit = 5
): LeaderboardEntry[] {
  return buildRankedEntriesForTimeControl(timeControl).slice(0, limit);
}

export function getSamplePaginatedLeaderboard(
  filters: LeaderboardQueryFilters
): PaginatedLeaderboardResult {
  const allRankedEntries = buildRankedEntriesForTimeControl(filters.timeControl);

  const filteredEntries = allRankedEntries.filter((entry) => {
    if (
      filters.locationFilter !== "all" &&
      entry.regionType !== filters.locationFilter
    ) {
      return false;
    }

    if (filters.ratingRangeFilter === "2000+" && entry.currentRating < 2000) {
      return false;
    }

    if (
      filters.ratingRangeFilter === "1800-1999" &&
      (entry.currentRating < 1800 || entry.currentRating > 1999)
    ) {
      return false;
    }

    if (
      filters.ratingRangeFilter === "under-1800" &&
      entry.currentRating >= 1800
    ) {
      return false;
    }

    if (filters.searchQuery.length > 0) {
      const normalizedSearch = filters.searchQuery.toLowerCase().replace(/^@/, "");
      const matchesName = entry.fullName.toLowerCase().includes(normalizedSearch);
      const matchesUsername = entry.chesscomUsername.includes(normalizedSearch);
      const matchesCity = entry.city.toLowerCase().includes(normalizedSearch);
      if (!matchesName && !matchesUsername && !matchesCity) {
        return false;
      }
    }

    return true;
  });

  const sortedEntries = [...filteredEntries].sort((firstEntry, secondEntry) =>
    filters.sortOrder === "rating-asc"
      ? firstEntry.currentRating - secondEntry.currentRating
      : secondEntry.currentRating - firstEntry.currentRating
  );

  const totalFilteredCount = sortedEntries.length;
  const totalPages = Math.max(1, Math.ceil(totalFilteredCount / filters.pageSize));
  const clampedPage = Math.min(filters.pageNumber, totalPages);
  const startIndex = (clampedPage - 1) * filters.pageSize;

  return {
    entries: sortedEntries.slice(startIndex, startIndex + filters.pageSize),
    totalFilteredCount,
    totalVerifiedPlayersCount: allRankedEntries.length,
    pageNumber: clampedPage,
    pageSize: filters.pageSize,
    totalPages,
    lastSyncedAt: SAMPLE_SYNC_TIMESTAMP_ISO,
    isSampleData: true,
  };
}

export function getSamplePlayerProfileByUsername(
  requestedUsername: string
): PlayerProfileData | null {
  const normalizedTarget = requestedUsername.toLowerCase().replace(/^@/, "");
  const matchingSeed = SAMPLE_PLAYER_SEEDS.find(
    (seed) => seed.chesscomDisplayUsername.toLowerCase() === normalizedTarget
  );

  if (!matchingSeed) {
    return null;
  }

  const rapidEntries = buildRankedEntriesForTimeControl("rapid");
  const blitzEntries = buildRankedEntriesForTimeControl("blitz");
  const bulletEntries = buildRankedEntriesForTimeControl("bullet");

  const findRank = (entries: LeaderboardEntry[]) =>
    entries.find((entry) => entry.playerId === matchingSeed.playerId)
      ?.nationalRank ?? null;

  const buildRatingCard = (
    timeControl: ChessTimeControl,
    nationalRank: number | null
  ): PlayerTimeControlRating => {
    const stats = matchingSeed[timeControl];
    const totalGamesCount = stats.wins + stats.draws + stats.losses;

    return {
      timeControl,
      currentRating: stats.rating,
      peakRating: stats.peak,
      ratingChangeSevenDays: stats.delta,
      nationalRank,
      winsCount: stats.wins,
      drawsCount: stats.draws,
      lossesCount: stats.losses,
      totalGamesCount,
      gamesLastThirtyDays: 24,
      currentWinStreak: stats.streak,
      winPercentage:
        totalGamesCount > 0
          ? Number(((stats.wins / totalGamesCount) * 100).toFixed(1))
          : 0,
    };
  };

  const ratingsByTimeControl: Record<ChessTimeControl, PlayerTimeControlRating> = {
    rapid: buildRatingCard("rapid", findRank(rapidEntries)),
    blitz: buildRatingCard("blitz", findRank(blitzEntries)),
    bullet: buildRatingCard("bullet", findRank(bulletEntries)),
  };

  const totalWins =
    matchingSeed.rapid.wins + matchingSeed.blitz.wins + matchingSeed.bullet.wins;
  const totalDraws =
    matchingSeed.rapid.draws +
    matchingSeed.blitz.draws +
    matchingSeed.bullet.draws;
  const totalLosses =
    matchingSeed.rapid.losses +
    matchingSeed.blitz.losses +
    matchingSeed.bullet.losses;
  const totalGamesTracked = totalWins + totalDraws + totalLosses;

  const playerIdentity: PlayerIdentity = {
    playerId: matchingSeed.playerId,
    clerkUserId: `sample_user_${matchingSeed.playerId}`,
    chesscomUsername: matchingSeed.chesscomDisplayUsername.toLowerCase(),
    chesscomDisplayUsername: matchingSeed.chesscomDisplayUsername,
    fullName: matchingSeed.fullName,
    city: matchingSeed.city,
    regionType: matchingSeed.regionType,
    avatarUrl: null,
    chesscomProfileUrl: `https://www.chess.com/member/${matchingSeed.chesscomDisplayUsername.toLowerCase()}`,
    chesscomTitle: null,
    accountStatus: "verified",
    verificationMethod: "location_code",
    verifiedAt: matchingSeed.joinedIso,
    chesscomJoinedAt: matchingSeed.joinedIso,
    lastSyncedAt: SAMPLE_SYNC_TIMESTAMP_ISO,
    lastManualSyncAt: null,
    createdAt: matchingSeed.joinedIso,
  };

  const sampleRecentGames: ImportedChessGame[] = [
    {
      gameId: 101,
      chesscomGameUrl: `https://www.chess.com/member/${playerIdentity.chesscomUsername}`,
      timeControl: "rapid",
      timeClassDetail: "10+0",
      playerColor: "white",
      opponentUsername: "KofiMensah_GH",
      opponentRating: matchingSeed.rapid.rating - 38,
      playerRatingAfter: matchingSeed.rapid.rating,
      ratingDelta: 7,
      gameResult: "win",
      playedAt: "2026-11-29T15:10:00.000Z",
    },
    {
      gameId: 102,
      chesscomGameUrl: `https://www.chess.com/member/${playerIdentity.chesscomUsername}`,
      timeControl: "rapid",
      timeClassDetail: "15+10",
      playerColor: "black",
      opponentUsername:
        matchingSeed.chesscomDisplayUsername === "FatmataChess"
          ? "AnsuSL_232"
          : "FatmataChess",
      opponentRating: 2076,
      playerRatingAfter: matchingSeed.rapid.rating - 7,
      ratingDelta: 6,
      gameResult: "win",
      playedAt: "2026-11-28T19:40:00.000Z",
    },
    {
      gameId: 103,
      chesscomGameUrl: `https://www.chess.com/member/${playerIdentity.chesscomUsername}`,
      timeControl: "rapid",
      timeClassDetail: "10+0",
      playerColor: "white",
      opponentUsername: "TundeO_NG",
      opponentRating: matchingSeed.rapid.rating + 17,
      playerRatingAfter: matchingSeed.rapid.rating - 13,
      ratingDelta: 1,
      gameResult: "draw",
      playedAt: "2026-11-27T17:20:00.000Z",
    },
    {
      gameId: 104,
      chesscomGameUrl: `https://www.chess.com/member/${playerIdentity.chesscomUsername}`,
      timeControl: "blitz",
      timeClassDetail: "3+2",
      playerColor: "black",
      opponentUsername:
        matchingSeed.chesscomDisplayUsername === "IKoroma_SL"
          ? "MConteh99"
          : "IKoroma_SL",
      opponentRating: 2042,
      playerRatingAfter: matchingSeed.blitz.rating,
      ratingDelta: -9,
      gameResult: "loss",
      playedAt: "2026-11-26T21:05:00.000Z",
    },
  ];

  const highestControl: ChessTimeControl =
    matchingSeed.rapid.peak >= matchingSeed.blitz.peak &&
    matchingSeed.rapid.peak >= matchingSeed.bullet.peak
      ? "rapid"
      : matchingSeed.blitz.peak >= matchingSeed.bullet.peak
        ? "blitz"
        : "bullet";

  return {
    player: playerIdentity,
    ratingsByTimeControl,
    ratingHistoryByTimeControl: {
      rapid: buildSampleRatingHistory(
        matchingSeed.rapid.rating,
        matchingSeed.rapid.delta
      ),
      blitz: buildSampleRatingHistory(
        matchingSeed.blitz.rating,
        matchingSeed.blitz.delta
      ),
      bullet: buildSampleRatingHistory(
        matchingSeed.bullet.rating,
        matchingSeed.bullet.delta
      ),
    },
    performanceSummary: {
      totalGamesTracked,
      totalWins,
      totalDraws,
      totalLosses,
      overallWinPercentage:
        totalGamesTracked > 0
          ? Number(((totalWins / totalGamesTracked) * 100).toFixed(1))
          : 0,
      currentWinStreak: Math.max(
        matchingSeed.rapid.streak,
        matchingSeed.blitz.streak,
        matchingSeed.bullet.streak
      ),
      highestRecordedRating: matchingSeed[highestControl].peak,
      highestRecordedTimeControl: highestControl,
    },
    recentGames: sampleRecentGames,
    isSampleData: true,
  };
}
