import type {
  AccountVerificationMethod,
  ChessGameResult,
  ChessPieceColor,
  ChessTimeControl,
  PlayerAccountStatus,
  PlayerRegionType,
} from "@/types/chess";

export interface PlayerIdentity {
  playerId: number;
  clerkUserId: string;
  chesscomUsername: string;
  chesscomDisplayUsername: string;
  fullName: string;
  city: string;
  regionType: PlayerRegionType;
  avatarUrl: string | null;
  chesscomProfileUrl: string;
  chesscomTitle: string | null;
  accountStatus: PlayerAccountStatus;
  verificationMethod: AccountVerificationMethod | null;
  verifiedAt: string | null;
  chesscomJoinedAt: string | null;
  lastSyncedAt: string | null;
  lastManualSyncAt: string | null;
  createdAt: string;
}

export interface PlayerTimeControlRating {
  timeControl: ChessTimeControl;
  currentRating: number | null;
  peakRating: number | null;
  ratingChangeSevenDays: number;
  nationalRank: number | null;
  winsCount: number;
  drawsCount: number;
  lossesCount: number;
  totalGamesCount: number;
  gamesLastThirtyDays: number;
  currentWinStreak: number;
  winPercentage: number;
}

export interface RatingHistoryPoint {
  snapshotDate: string;
  rating: number;
}

export interface ImportedChessGame {
  gameId: number;
  chesscomGameUrl: string;
  timeControl: ChessTimeControl;
  timeClassDetail: string;
  playerColor: ChessPieceColor;
  opponentUsername: string;
  opponentRating: number | null;
  playerRatingAfter: number | null;
  ratingDelta: number | null;
  gameResult: ChessGameResult;
  playedAt: string;
}

export interface PlayerPerformanceSummary {
  totalGamesTracked: number;
  totalWins: number;
  totalDraws: number;
  totalLosses: number;
  overallWinPercentage: number;
  currentWinStreak: number;
  highestRecordedRating: number | null;
  highestRecordedTimeControl: ChessTimeControl | null;
}

export interface PlayerProfileData {
  player: PlayerIdentity;
  ratingsByTimeControl: Record<ChessTimeControl, PlayerTimeControlRating>;
  ratingHistoryByTimeControl: Record<ChessTimeControl, RatingHistoryPoint[]>;
  performanceSummary: PlayerPerformanceSummary;
  recentGames: ImportedChessGame[];
  isSampleData?: boolean;
}
