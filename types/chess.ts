export type ChessTimeControl = "rapid" | "blitz" | "bullet";

export type PlayerRegionType = "sierra_leone" | "diaspora";

export type PlayerAccountStatus =
  | "pending_verification"
  | "verified"
  | "suspended";

export type AccountVerificationMethod = "location_code" | "admin_manual";

export type ChessGameResult = "win" | "draw" | "loss";

export type ChessPieceColor = "white" | "black";

export type RatingChartTimeframe = "7d" | "30d" | "90d" | "all";

export const CHESS_TIME_CONTROLS: readonly ChessTimeControl[] = [
  "rapid",
  "blitz",
  "bullet",
] as const;

export const TIME_CONTROL_LABELS: Record<ChessTimeControl, string> = {
  rapid: "Rapid",
  blitz: "Blitz",
  bullet: "Bullet",
};
