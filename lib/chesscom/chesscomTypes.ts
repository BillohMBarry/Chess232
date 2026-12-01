import type { ChessGameResult, ChessPieceColor, ChessTimeControl } from "@/types/chess";

export interface ChesscomPublicPlayerProfile {
  player_id?: number;
  url: string;
  username: string;
  name?: string;
  title?: string;
  status?: string;
  avatar?: string;
  location?: string;
  country?: string;
  joined?: number;
  last_online?: number;
  followers?: number;
}

export interface ChesscomTimeControlStatsSection {
  last?: {
    rating?: number;
    date?: number;
    rd?: number;
  };
  best?: {
    rating?: number;
    date?: number;
    game?: string;
  };
  record?: {
    win?: number;
    loss?: number;
    draw?: number;
  };
}

export interface ChesscomPlayerStatsResponse {
  chess_rapid?: ChesscomTimeControlStatsSection;
  chess_blitz?: ChesscomTimeControlStatsSection;
  chess_bullet?: ChesscomTimeControlStatsSection;
}

export interface ChesscomArchiveSide {
  username?: string;
  rating?: number;
  result?: string;
}

export interface ChesscomRawArchiveGame {
  url?: string;
  end_time?: number;
  rated?: boolean;
  time_class?: string;
  time_control?: string;
  white?: ChesscomArchiveSide;
  black?: ChesscomArchiveSide;
}

export interface ChesscomArchivesIndexResponse {
  archives?: string[];
}

export interface ChesscomMonthlyGamesResponse {
  games?: ChesscomRawArchiveGame[];
}

export interface NormalizedPlayerGameRecord {
  chesscomGameUrl: string;
  timeControl: ChessTimeControl;
  timeClassDetail: string;
  playerColor: ChessPieceColor;
  opponentUsername: string;
  opponentRating: number | null;
  playerRatingAfter: number | null;
  ratingDelta: number | null;
  gameResult: ChessGameResult;
  playedAtIso: string;
}

export interface DailyRatingSnapshotRecord {
  timeControl: ChessTimeControl;
  snapshotDate: string;
  rating: number;
}
