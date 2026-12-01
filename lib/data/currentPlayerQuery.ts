import "server-only";

import { io } from "next/cache";
import { auth } from "@clerk/nextjs/server";
import {
  isClerkServerConfigured,
  isSupabaseAdminConfigured,
} from "@/lib/config/environment";
import { createAdminSupabaseServerClient } from "@/lib/supabase/adminServerClient";
import {
  VERIFICATION_MAX_ATTEMPTS_PER_CHALLENGE,
  VERIFICATION_VERIFY_COOLDOWN_SECONDS,
  calculateNextVerifyAvailableAtIso,
} from "@/lib/verification/verificationTiming";
import type { PlayerIdentity } from "@/types/player";

export interface AuthenticatedActiveChallenge {
  challengeId: number;
  chesscomUsername: string;
  verificationCode: string;
  createdAt: string;
  expiresAt: string;
  attemptCount: number;
  maxAttempts: number;
  nextVerifyAvailableAt: string | null;
  lastObservedLocation: string | null;
}

export interface AuthenticatedPlayerContext {
  clerkUserId: string | null;
  serverNowIso: string | null;
  player: PlayerIdentity | null;
  activeChallenge: AuthenticatedActiveChallenge | null;
}

interface RawVerificationChallengeRow {
  id: number | string;
  chesscom_username: string;
  verification_code: string;
  created_at?: string | null;
  expires_at: string;
  attempt_count?: number | null;
  last_attempt_at?: string | null;
  last_observed_location?: string | null;
}

export async function getAuthenticatedPlayerContext(): Promise<AuthenticatedPlayerContext> {
  if (!isClerkServerConfigured()) {
    return {
      clerkUserId: null,
      serverNowIso: null,
      player: null,
      activeChallenge: null,
    };
  }

  const { userId: clerkUserId } = await auth();
  if (!clerkUserId || !isSupabaseAdminConfigured()) {
    return {
      clerkUserId: clerkUserId ?? null,
      serverNowIso: null,
      player: null,
      activeChallenge: null,
    };
  }

  await io();

  const supabaseAdminClient = createAdminSupabaseServerClient();
  const currentNowMilliseconds = Date.now();
  const currentIsoTimestamp = new Date(currentNowMilliseconds).toISOString();

  const [playerResult, primaryChallengeResult] = await Promise.all([
    supabaseAdminClient
      .from("players")
      .select("*")
      .eq("clerk_user_id", clerkUserId)
      .maybeSingle(),
    supabaseAdminClient
      .from("verification_challenges")
      .select(
        "id, chesscom_username, verification_code, created_at, expires_at, attempt_count, last_attempt_at, last_observed_location"
      )
      .eq("clerk_user_id", clerkUserId)
      .eq("challenge_status", "pending")
      .gt("expires_at", currentIsoTimestamp)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);

  let challengeRow =
    (primaryChallengeResult.data as RawVerificationChallengeRow | null) ?? null;

  // Backward-compatible fallback if migration 20261130210000 has not been applied yet
  if (
    !challengeRow &&
    primaryChallengeResult.error &&
    primaryChallengeResult.error.code === "42703"
  ) {
    console.warn(
      "Verification attempt tracking columns not found; apply migration 20261130210000_add_verification_challenge_attempt_tracking.sql."
    );
    const legacyChallengeResult = await supabaseAdminClient
      .from("verification_challenges")
      .select("id, chesscom_username, verification_code, created_at, expires_at")
      .eq("clerk_user_id", clerkUserId)
      .eq("challenge_status", "pending")
      .gt("expires_at", currentIsoTimestamp)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    challengeRow =
      (legacyChallengeResult.data as RawVerificationChallengeRow | null) ?? null;
  }

  const playerRow = playerResult.data;
  const mappedPlayer: PlayerIdentity | null = playerRow
    ? {
        playerId: Number(playerRow.id),
        clerkUserId: String(playerRow.clerk_user_id),
        chesscomUsername: String(playerRow.chesscom_username),
        chesscomDisplayUsername: String(playerRow.chesscom_display_username),
        fullName: String(playerRow.full_name),
        city: String(playerRow.city),
        regionType: playerRow.region_type,
        avatarUrl: playerRow.avatar_url ?? null,
        chesscomProfileUrl: String(playerRow.chesscom_profile_url),
        chesscomTitle: playerRow.chesscom_title ?? null,
        accountStatus: playerRow.account_status,
        verificationMethod: playerRow.verification_method ?? null,
        verifiedAt: playerRow.verified_at ?? null,
        chesscomJoinedAt: playerRow.chesscom_joined_at ?? null,
        lastSyncedAt: playerRow.last_synced_at ?? null,
        lastManualSyncAt: playerRow.last_manual_sync_at ?? null,
        createdAt: String(playerRow.created_at),
      }
    : null;

  const activeChallenge: AuthenticatedActiveChallenge | null = challengeRow
    ? {
        challengeId: Number(challengeRow.id),
        chesscomUsername: String(challengeRow.chesscom_username),
        verificationCode: String(challengeRow.verification_code),
        createdAt: String(challengeRow.created_at ?? currentIsoTimestamp),
        expiresAt: String(challengeRow.expires_at),
        attemptCount: Number(challengeRow.attempt_count ?? 0),
        maxAttempts: VERIFICATION_MAX_ATTEMPTS_PER_CHALLENGE,
        nextVerifyAvailableAt: calculateNextVerifyAvailableAtIso(
          challengeRow.last_attempt_at,
          VERIFICATION_VERIFY_COOLDOWN_SECONDS,
          currentNowMilliseconds
        ),
        lastObservedLocation: challengeRow.last_observed_location ?? null,
      }
    : null;

  return {
    clerkUserId,
    serverNowIso: currentIsoTimestamp,
    player: mappedPlayer,
    activeChallenge,
  };
}
