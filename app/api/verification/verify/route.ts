import { auth } from "@clerk/nextjs/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { SeverityNumber } from "@opentelemetry/api-logs";
import { after } from "next/server";
import { flushPostHogLogs, posthogLogger } from "@/instrumentation";
import { isSupabaseAdminConfigured } from "@/lib/config/environment";
import {
  buildCorsHeadersForRequest,
  isRequestOriginAllowed,
} from "@/lib/security/requestOriginGuard";
import {
  completeVerificationSchema,
  extractValidationFieldErrors,
} from "@/lib/validation/playerSchemas";
import { createAdminSupabaseServerClient } from "@/lib/supabase/adminServerClient";
import { fetchChesscomPlayerProfile } from "@/lib/chesscom/chesscomApiClient";
import { doesLocationContainVerificationCode } from "@/lib/chesscom/ratingAnalyticsCalculator";
import { synchronizePlayerFromChesscom } from "@/lib/chesscom/syncPlayerService";
import {
  VERIFICATION_MAX_ATTEMPTS_PER_CHALLENGE,
  VERIFICATION_VERIFY_COOLDOWN_SECONDS,
  calculateNextVerifyAvailableAtIso,
  calculateRemainingSecondsFromIso,
} from "@/lib/verification/verificationTiming";

const INITIAL_ARCHIVE_MONTHS_TO_IMPORT = 6;

interface StoredVerificationChallengeRow {
  id: number | string;
  chesscom_username: string;
  verification_code: string;
  challenge_status: string;
  expires_at: string;
  attempt_count?: number | null;
  last_attempt_at?: string | null;
  last_observed_location?: string | null;
}

// eslint-disable-next-line @clerk/next/require-auth-protection -- CORS preflight requests do not carry auth credentials and return no protected data.
export async function OPTIONS(request: NextRequest) {
  const originHeader = request.headers.get("origin");
  return new NextResponse(null, {
    status: 204,
    headers: buildCorsHeadersForRequest(originHeader, "POST, OPTIONS"),
  });
}

export async function POST(request: NextRequest) {
  const { userId } = await auth();
  if (!userId) {
    const unauthenticatedOriginHeader = request.headers.get("origin");
    const unauthenticatedCorsHeaders = buildCorsHeadersForRequest(
      unauthenticatedOriginHeader,
      "POST, OPTIONS"
    );
    return NextResponse.json(
      {
        success: false,
        errorCode: "SESSION_EXPIRED",
        verificationState: "session_expired",
        error:
          "Your sign-in session has expired. Please sign in again to complete verification.",
      },
      { status: 401, headers: unauthenticatedCorsHeaders }
    );
  }

  const clerkUserId = userId;
  const originHeader = request.headers.get("origin");
  const corsHeaders = buildCorsHeadersForRequest(originHeader, "POST, OPTIONS");

  if (!isRequestOriginAllowed(originHeader)) {
    return NextResponse.json(
      { success: false, error: "Request origin is not permitted." },
      { status: 403, headers: corsHeaders }
    );
  }

  if (!isSupabaseAdminConfigured()) {
    return NextResponse.json(
      {
        success: false,
        error:
          "Database credentials are not configured on this environment yet.",
      },
      { status: 503, headers: corsHeaders }
    );
  }

  let rawRequestBody: unknown;
  try {
    rawRequestBody = await request.json();
  } catch {
    return NextResponse.json(
      { success: false, error: "Invalid verification challenge request." },
      { status: 400, headers: corsHeaders }
    );
  }

  try {
    const validationResult =
      completeVerificationSchema.safeParse(rawRequestBody);

    if (!validationResult.success) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid verification challenge request.",
          fieldErrors: extractValidationFieldErrors(validationResult.error),
        },
        { status: 400, headers: corsHeaders }
      );
    }

    const { challengeId } = validationResult.data;
    const supabaseAdminClient = createAdminSupabaseServerClient();
    const currentNowMilliseconds = Date.now();
    const serverNowIso = new Date(currentNowMilliseconds).toISOString();

    const primaryChallengeQuery = await supabaseAdminClient
      .from("verification_challenges")
      .select(
        "id, chesscom_username, verification_code, challenge_status, expires_at, attempt_count, last_attempt_at, last_observed_location"
      )
      .eq("id", challengeId)
      .eq("clerk_user_id", clerkUserId)
      .maybeSingle();

    let challengeRow =
      (primaryChallengeQuery.data as StoredVerificationChallengeRow | null) ??
      null;
    let hasAttemptTrackingColumns = true;

    // Backward-compatible fallback if migration 20261130210000 has not been applied yet
    if (
      !challengeRow &&
      primaryChallengeQuery.error &&
      primaryChallengeQuery.error.code === "42703"
    ) {
      hasAttemptTrackingColumns = false;
      console.warn(
        "Verification attempt tracking columns not found; apply migration 20261130210000_add_verification_challenge_attempt_tracking.sql."
      );
      const legacyChallengeQuery = await supabaseAdminClient
        .from("verification_challenges")
        .select(
          "id, chesscom_username, verification_code, challenge_status, expires_at"
        )
        .eq("id", challengeId)
        .eq("clerk_user_id", clerkUserId)
        .maybeSingle();

      challengeRow =
        (legacyChallengeQuery.data as StoredVerificationChallengeRow | null) ??
        null;
    }

    if (!challengeRow) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Verification challenge was not found or is no longer active. Please generate a new code.",
        },
        { status: 404, headers: corsHeaders }
      );
    }

    const chesscomUsername = String(challengeRow.chesscom_username);

    // Handle idempotent re-verification if this challenge was already completed
    if (challengeRow.challenge_status === "verified") {
      const { data: alreadyVerifiedPlayer } = await supabaseAdminClient
        .from("players")
        .select("id, chesscom_username, account_status")
        .eq("clerk_user_id", clerkUserId)
        .eq("chesscom_username", chesscomUsername)
        .maybeSingle();

      if (alreadyVerifiedPlayer?.account_status === "verified") {
        return NextResponse.json(
          {
            success: true,
            verified: true,
            verificationState: "verified",
            chesscomUsername,
            gamesImportedCount: 0,
            initialSyncCompleted: true,
            redirectUrl: `/players/${chesscomUsername}`,
          },
          { status: 200, headers: corsHeaders }
        );
      }
    }

    if (challengeRow.challenge_status !== "pending") {
      return NextResponse.json(
        {
          success: false,
          error:
            "Verification challenge was not found or is no longer active. Please generate a new code.",
        },
        { status: 404, headers: corsHeaders }
      );
    }

    if (Date.parse(challengeRow.expires_at) <= currentNowMilliseconds) {
      await supabaseAdminClient
        .from("verification_challenges")
        .update({ challenge_status: "expired" })
        .eq("id", challengeId);

      return NextResponse.json(
        {
          success: false,
          verified: false,
          verificationState: "expired",
          serverNow: serverNowIso,
          error:
            "Your verification code has expired. Generate a fresh code to continue.",
        },
        { status: 410, headers: corsHeaders }
      );
    }

    const currentAttemptCount = Number(challengeRow.attempt_count ?? 0);

    if (currentAttemptCount >= VERIFICATION_MAX_ATTEMPTS_PER_CHALLENGE) {
      return NextResponse.json(
        {
          success: false,
          verified: false,
          verificationState: "attempts_exhausted",
          attemptCount: currentAttemptCount,
          maxAttempts: VERIFICATION_MAX_ATTEMPTS_PER_CHALLENGE,
          serverNow: serverNowIso,
          error:
            "You have reached the maximum number of verification checks for this code. Please generate a fresh verification code.",
        },
        { status: 429, headers: corsHeaders }
      );
    }

    const activeNextVerifyAvailableAt = calculateNextVerifyAvailableAtIso(
      challengeRow.last_attempt_at,
      VERIFICATION_VERIFY_COOLDOWN_SECONDS,
      currentNowMilliseconds
    );

    if (activeNextVerifyAvailableAt) {
      const retryAfterSeconds = calculateRemainingSecondsFromIso(
        activeNextVerifyAvailableAt,
        currentNowMilliseconds
      );

      return NextResponse.json(
        {
          success: false,
          verified: false,
          verificationState: "cooldown_active",
          retryAfterSeconds,
          nextVerifyAvailableAt: activeNextVerifyAvailableAt,
          attemptCount: currentAttemptCount,
          maxAttempts: VERIFICATION_MAX_ATTEMPTS_PER_CHALLENGE,
          currentObservedLocation: challengeRow.last_observed_location ?? null,
          serverNow: serverNowIso,
          error: `Please wait ${retryAfterSeconds} ${retryAfterSeconds === 1 ? "second" : "seconds"} before checking Chess.com again.`,
        },
        {
          status: 429,
          headers: {
            ...corsHeaders,
            "Retry-After": String(retryAfterSeconds),
          },
        }
      );
    }

    const expectedVerificationCode = String(challengeRow.verification_code);

    const profileCheckResult = await fetchChesscomPlayerProfile(
      chesscomUsername,
      { bypassCache: true }
    );

    if (profileCheckResult.status === 429) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Chess.com temporarily rate limited this check. Please wait 30 seconds and click Verify again.",
          retryAfterSeconds: 30,
        },
        {
          status: 429,
          headers: { ...corsHeaders, "Retry-After": "30" },
        }
      );
    }

    if (
      profileCheckResult.networkError ||
      profileCheckResult.status >= 500
    ) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Chess.com is temporarily unreachable or slow to respond. Please retry in a moment.",
        },
        { status: 503, headers: corsHeaders }
      );
    }

    if (profileCheckResult.status !== 200 || !profileCheckResult.data) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Could not load your public Chess.com profile. Please retry in a moment.",
        },
        { status: 502, headers: corsHeaders }
      );
    }

    const observedLocation = profileCheckResult.data.location ?? null;
    const isCodePresentInLocation = doesLocationContainVerificationCode(
      observedLocation,
      expectedVerificationCode
    );
    const updatedAttemptCount = currentAttemptCount + 1;

    if (!isCodePresentInLocation) {
      const nextVerifyAvailableAtIso = new Date(
        currentNowMilliseconds + VERIFICATION_VERIFY_COOLDOWN_SECONDS * 1000
      ).toISOString();

      if (hasAttemptTrackingColumns) {
        const { error: attemptUpdateError } = await supabaseAdminClient
          .from("verification_challenges")
          .update({
            attempt_count: updatedAttemptCount,
            last_attempt_at: serverNowIso,
            last_observed_location: observedLocation,
          })
          .eq("id", challengeId);

        if (attemptUpdateError) {
          console.error(
            "Could not update verification attempt tracking:",
            attemptUpdateError
          );
        }
      }

      return NextResponse.json(
        {
          success: false,
          verified: false,
          verificationState: "pending_propagation",
          retryAfterSeconds: VERIFICATION_VERIFY_COOLDOWN_SECONDS,
          nextVerifyAvailableAt: nextVerifyAvailableAtIso,
          attemptCount: updatedAttemptCount,
          maxAttempts: VERIFICATION_MAX_ATTEMPTS_PER_CHALLENGE,
          currentObservedLocation: observedLocation,
          serverNow: serverNowIso,
          message: `Chess.com has not shown "${expectedVerificationCode}" in your public Location field yet. Public profile changes can take 30 seconds to a few minutes to refresh.`,
        },
        { status: 200, headers: corsHeaders }
      );
    }

    const verifiedAtIso = new Date().toISOString();
    const resolvedProfileUrl =
      profileCheckResult.data.url ||
      `https://www.chess.com/member/${chesscomUsername}`;

    const { data: verifiedPlayerRow, error: verifyUpdateError } =
      await supabaseAdminClient
        .from("players")
        .update({
          account_status: "verified",
          verification_method: "location_code",
          verified_at: verifiedAtIso,
          avatar_url: profileCheckResult.data.avatar ?? null,
          chesscom_title: profileCheckResult.data.title ?? null,
          chesscom_profile_url: resolvedProfileUrl,
        })
        .eq("clerk_user_id", clerkUserId)
        .eq("chesscom_username", chesscomUsername)
        .select("id, chesscom_username")
        .single();

    if (verifyUpdateError || !verifiedPlayerRow) {
      console.error("Player verification update failed:", verifyUpdateError);
      return NextResponse.json(
        {
          success: false,
          error: "Could not finalize verification. Please retry.",
        },
        { status: 500, headers: corsHeaders }
      );
    }

    const challengeCompletionUpdate: Record<string, unknown> = {
      challenge_status: "verified",
      verified_at: verifiedAtIso,
    };

    if (hasAttemptTrackingColumns) {
      challengeCompletionUpdate.attempt_count = updatedAttemptCount;
      challengeCompletionUpdate.last_attempt_at = verifiedAtIso;
      challengeCompletionUpdate.last_observed_location = observedLocation;
    }

    await supabaseAdminClient
      .from("verification_challenges")
      .update(challengeCompletionUpdate)
      .eq("id", challengeId);

    // Import ratings and last 6 months of Chess.com game archives without failing a completed verification
    let gamesImportedCount = 0;
    let initialSyncCompleted = true;

    try {
      const syncSummary = await synchronizePlayerFromChesscom(
        Number(verifiedPlayerRow.id),
        chesscomUsername,
        {
          maxMonthsToImport: INITIAL_ARCHIVE_MONTHS_TO_IMPORT,
          triggerSource: "onboarding",
          bypassProfileCache: true,
        }
      );
      gamesImportedCount = syncSummary.gamesImportedCount;
    } catch (initialSyncError) {
      initialSyncCompleted = false;
      console.error(
        "Post-verification initial Chess.com sync failed (player remains verified):",
        initialSyncError
      );
    }

    revalidateTag("leaderboard", "max");
    revalidateTag("community-stats", "max");
    revalidateTag(`player:${chesscomUsername}`, "max");
    revalidatePath("/");
    revalidatePath("/leaderboard");
    revalidatePath(`/players/${chesscomUsername}`);

    posthogLogger?.emit({
      body: "player verification completed",
      severityNumber: SeverityNumber.INFO,
      attributes: {
        event: "player_verification_completed",
        games_imported_count: gamesImportedCount,
        initial_sync_completed: initialSyncCompleted,
      },
    });
    after(async () => {
      await flushPostHogLogs();
    });

    return NextResponse.json(
      {
        success: true,
        verified: true,
        verificationState: "verified",
        chesscomUsername,
        gamesImportedCount,
        initialSyncCompleted,
        redirectUrl: `/players/${chesscomUsername}`,
      },
      { status: 200, headers: corsHeaders }
    );
  } catch (verificationError) {
    console.error("Verification completion error:", verificationError);
    return NextResponse.json(
      {
        success: false,
        error: "Verification failed unexpectedly. Please try again.",
      },
      { status: 500, headers: corsHeaders }
    );
  }
}
