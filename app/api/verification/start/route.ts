import { auth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import { isSupabaseAdminConfigured } from "@/lib/config/environment";
import {
  buildCorsHeadersForRequest,
  isRequestOriginAllowed,
} from "@/lib/security/requestOriginGuard";
import {
  extractValidationFieldErrors,
  startVerificationSchema,
} from "@/lib/validation/playerSchemas";
import { createAdminSupabaseServerClient } from "@/lib/supabase/adminServerClient";
import { fetchChesscomPlayerProfile } from "@/lib/chesscom/chesscomApiClient";
import { generateAccountVerificationCode } from "@/lib/chesscom/ratingAnalyticsCalculator";
import {
  VERIFICATION_CODE_EXPIRY_MINUTES,
  VERIFICATION_MAX_ATTEMPTS_PER_CHALLENGE,
  VERIFICATION_START_COOLDOWN_SECONDS,
  VERIFICATION_START_MAX_CHALLENGES_PER_HOUR,
  VERIFICATION_VERIFY_COOLDOWN_SECONDS,
  calculateNextVerifyAvailableAtIso,
  calculateRemainingSecondsFromIso,
} from "@/lib/verification/verificationTiming";

interface ActiveVerificationChallengeRecord {
  id: number | string;
  chesscom_username: string;
  verification_code: string;
  created_at: string;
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
        error:
          "Your sign-in session has expired. Please sign in to verify your Chess.com account.",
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
      { success: false, error: "Invalid verification request payload." },
      { status: 400, headers: corsHeaders }
    );
  }

  try {
    const validationResult = startVerificationSchema.safeParse(rawRequestBody);

    if (!validationResult.success) {
      return NextResponse.json(
        {
          success: false,
          error: "Please correct the highlighted fields.",
          fieldErrors: extractValidationFieldErrors(validationResult.error),
        },
        { status: 400, headers: corsHeaders }
      );
    }

    const { fullName, city, regionType, chesscomUsername, regenerateCode } =
      validationResult.data;

    const supabaseAdminClient = createAdminSupabaseServerClient();
    const currentNowMilliseconds = Date.now();
    const serverNowIso = new Date(currentNowMilliseconds).toISOString();

    // Prevent an already-verified or suspended user from claiming a different Chess.com username
    const { data: existingOwnPlayer, error: existingOwnPlayerError } =
      await supabaseAdminClient
        .from("players")
        .select("id, chesscom_username, account_status")
        .eq("clerk_user_id", clerkUserId)
        .maybeSingle();

    if (existingOwnPlayerError) {
      console.error(
        "Failed to inspect existing player record:",
        existingOwnPlayerError
      );
      return NextResponse.json(
        {
          success: false,
          error: "Could not check your account status. Please try again.",
        },
        { status: 500, headers: corsHeaders }
      );
    }

    if (existingOwnPlayer?.account_status === "verified") {
      return NextResponse.json(
        {
          success: false,
          error: `Your account is already verified as @${existingOwnPlayer.chesscom_username}.`,
        },
        { status: 409, headers: corsHeaders }
      );
    }

    if (existingOwnPlayer?.account_status === "suspended") {
      return NextResponse.json(
        {
          success: false,
          error: "This community account is currently suspended.",
        },
        { status: 403, headers: corsHeaders }
      );
    }

    // Ensure no other member already owns, suspended, or is actively verifying this Chess.com handle
    const { data: existingHandleOwner, error: existingHandleOwnerError } =
      await supabaseAdminClient
        .from("players")
        .select("id, clerk_user_id, account_status")
        .eq("chesscom_username", chesscomUsername)
        .maybeSingle();

    if (existingHandleOwnerError) {
      console.error(
        "Failed to inspect Chess.com handle ownership:",
        existingHandleOwnerError
      );
      return NextResponse.json(
        {
          success: false,
          error:
            "Could not check whether this Chess.com username is available. Please retry.",
        },
        { status: 500, headers: corsHeaders }
      );
    }

    let shouldDeleteAbandonedPendingOwner = false;

    if (
      existingHandleOwner &&
      existingHandleOwner.clerk_user_id !== clerkUserId
    ) {
      if (existingHandleOwner.account_status === "verified") {
        return NextResponse.json(
          {
            success: false,
            error:
              "This Chess.com username is already claimed by another verified member.",
            fieldErrors: {
              chesscomUsername:
                "This Chess.com username is already verified by another member.",
            },
          },
          { status: 409, headers: corsHeaders }
        );
      }

      if (existingHandleOwner.account_status === "suspended") {
        return NextResponse.json(
          {
            success: false,
            error:
              "This Chess.com username is currently unavailable for community registration.",
            fieldErrors: {
              chesscomUsername:
                "This Chess.com username is currently unavailable.",
            },
          },
          { status: 409, headers: corsHeaders }
        );
      }

      if (existingHandleOwner.account_status === "pending_verification") {
        const { data: otherActiveChallenge } = await supabaseAdminClient
          .from("verification_challenges")
          .select("id, expires_at")
          .eq("clerk_user_id", existingHandleOwner.clerk_user_id)
          .eq("chesscom_username", chesscomUsername)
          .eq("challenge_status", "pending")
          .gt("expires_at", serverNowIso)
          .order("expires_at", { ascending: false })
          .limit(1)
          .maybeSingle();

        if (otherActiveChallenge) {
          return NextResponse.json(
            {
              success: false,
              error:
                "Another verification attempt for this Chess.com username is currently in progress. Please try again after it expires.",
              fieldErrors: {
                chesscomUsername:
                  "A verification attempt for this handle is currently active.",
              },
            },
            { status: 409, headers: corsHeaders }
          );
        }

        shouldDeleteAbandonedPendingOwner = true;
      }
    }

    // Verify that the Chess.com account exists and is in good standing
    const chesscomProfileResult = await fetchChesscomPlayerProfile(
      chesscomUsername,
      { bypassCache: true }
    );

    if (chesscomProfileResult.status === 404) {
      return NextResponse.json(
        {
          success: false,
          error: `Chess.com account "@${chesscomUsername}" could not be found.`,
          fieldErrors: {
            chesscomUsername: `No public Chess.com profile found for "${chesscomUsername}".`,
          },
        },
        { status: 404, headers: corsHeaders }
      );
    }

    if (chesscomProfileResult.status === 429) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Chess.com is temporarily rate limiting requests. Please wait a moment and try again.",
        },
        {
          status: 429,
          headers: { ...corsHeaders, "Retry-After": "30" },
        }
      );
    }

    if (
      chesscomProfileResult.networkError ||
      chesscomProfileResult.status >= 500 ||
      !chesscomProfileResult.data
    ) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Chess.com is temporarily unreachable or slow to respond. Please try again in a moment.",
        },
        { status: 503, headers: corsHeaders }
      );
    }

    const chesscomProfile = chesscomProfileResult.data;
    if (chesscomProfile.status === "closed:fair_play_violations") {
      return NextResponse.json(
        {
          success: false,
          error:
            "This Chess.com account is ineligible due to fair play closure.",
          fieldErrors: {
            chesscomUsername:
              "Accounts closed for fair play violations cannot join Chess232.",
          },
        },
        { status: 400, headers: corsHeaders }
      );
    }

    // Load the user's current active unexpired challenge (with graceful migration fallback)
    const primaryActiveChallengeQuery = await supabaseAdminClient
      .from("verification_challenges")
      .select(
        "id, chesscom_username, verification_code, created_at, expires_at, attempt_count, last_attempt_at, last_observed_location"
      )
      .eq("clerk_user_id", clerkUserId)
      .eq("challenge_status", "pending")
      .gt("expires_at", serverNowIso)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    let activeUserChallenge =
      (primaryActiveChallengeQuery.data as ActiveVerificationChallengeRecord | null) ??
      null;

    if (
      !activeUserChallenge &&
      primaryActiveChallengeQuery.error &&
      primaryActiveChallengeQuery.error.code === "42703"
    ) {
      const legacyActiveChallengeQuery = await supabaseAdminClient
        .from("verification_challenges")
        .select(
          "id, chesscom_username, verification_code, created_at, expires_at"
        )
        .eq("clerk_user_id", clerkUserId)
        .eq("challenge_status", "pending")
        .gt("expires_at", serverNowIso)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      activeUserChallenge =
        (legacyActiveChallengeQuery.data as ActiveVerificationChallengeRecord | null) ??
        null;
    }

    const displayUsername = chesscomProfile.username || chesscomUsername;
    const resolvedProfileUrl =
      chesscomProfile.url ||
      `https://www.chess.com/member/${chesscomUsername}`;
    const joinedAtIso =
      typeof chesscomProfile.joined === "number"
        ? new Date(chesscomProfile.joined * 1000).toISOString()
        : null;

    // Remove abandoned unverified handle collision before upserting
    if (shouldDeleteAbandonedPendingOwner && existingHandleOwner) {
      const { error: deleteAbandonedOwnerError } = await supabaseAdminClient
        .from("players")
        .delete()
        .eq("id", existingHandleOwner.id)
        .eq("account_status", "pending_verification");

      if (deleteAbandonedOwnerError) {
        console.error(
          "Failed to clear abandoned pending handle record:",
          deleteAbandonedOwnerError
        );
        return NextResponse.json(
          {
            success: false,
            error:
              "Could not prepare your player record right now. Please retry in a moment.",
          },
          { status: 500, headers: corsHeaders }
        );
      }
    }

    const { error: playerUpsertError } = await supabaseAdminClient
      .from("players")
      .upsert(
        {
          clerk_user_id: clerkUserId,
          chesscom_username: chesscomUsername,
          chesscom_display_username: displayUsername,
          full_name: fullName,
          city,
          region_type: regionType,
          avatar_url: chesscomProfile.avatar ?? null,
          chesscom_profile_url: resolvedProfileUrl,
          chesscom_title: chesscomProfile.title ?? null,
          account_status: "pending_verification",
          chesscom_joined_at: joinedAtIso,
        },
        { onConflict: "clerk_user_id" }
      );

    if (playerUpsertError) {
      console.error("Player onboarding upsert failed:", playerUpsertError);
      return NextResponse.json(
        {
          success: false,
          error: "Could not initialize your player record. Please retry.",
        },
        { status: 500, headers: corsHeaders }
      );
    }

    // Reuse an existing unexpired challenge for the same username unless regeneration was explicitly requested
    if (
      activeUserChallenge &&
      activeUserChallenge.chesscom_username === chesscomUsername &&
      !regenerateCode
    ) {
      const existingNextVerifyAvailableAt = calculateNextVerifyAvailableAtIso(
        activeUserChallenge.last_attempt_at,
        VERIFICATION_VERIFY_COOLDOWN_SECONDS,
        currentNowMilliseconds
      );

      return NextResponse.json(
        {
          success: true,
          reusedExistingChallenge: true,
          challengeId: Number(activeUserChallenge.id),
          verificationCode: String(activeUserChallenge.verification_code),
          createdAt: String(activeUserChallenge.created_at),
          expiresAt: String(activeUserChallenge.expires_at),
          serverNow: serverNowIso,
          attemptCount: Number(activeUserChallenge.attempt_count ?? 0),
          maxAttempts: VERIFICATION_MAX_ATTEMPTS_PER_CHALLENGE,
          nextVerifyAvailableAt: existingNextVerifyAvailableAt,
          lastObservedLocation:
            activeUserChallenge.last_observed_location ?? null,
          chesscomProfilePreview: {
            username: displayUsername,
            avatarUrl: chesscomProfile.avatar ?? null,
            profileUrl: resolvedProfileUrl,
          },
        },
        { status: 200, headers: corsHeaders }
      );
    }

    // Enforce short regeneration cooldown only when superseding an active unexpired challenge
    if (activeUserChallenge) {
      const nextRegenerationAvailableAtIso = calculateNextVerifyAvailableAtIso(
        activeUserChallenge.created_at,
        VERIFICATION_START_COOLDOWN_SECONDS,
        currentNowMilliseconds
      );

      if (nextRegenerationAvailableAtIso) {
        const retryAfterSeconds = calculateRemainingSecondsFromIso(
          nextRegenerationAvailableAtIso,
          currentNowMilliseconds
        );

        return NextResponse.json(
          {
            success: false,
            error: `A verification code was just generated. Please wait ${retryAfterSeconds} ${retryAfterSeconds === 1 ? "second" : "seconds"} before generating a new one.`,
            retryAfterSeconds,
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
    }

    // Enforce hourly challenge generation cap per Clerk user
    const oneHourAgoIso = new Date(
      currentNowMilliseconds - 60 * 60 * 1000
    ).toISOString();
    const { data: recentUserChallenges } = await supabaseAdminClient
      .from("verification_challenges")
      .select("id, created_at")
      .eq("clerk_user_id", clerkUserId)
      .gte("created_at", oneHourAgoIso)
      .order("created_at", { ascending: true });

    if (
      Array.isArray(recentUserChallenges) &&
      recentUserChallenges.length >= VERIFICATION_START_MAX_CHALLENGES_PER_HOUR
    ) {
      const oldestChallengeCreatedAt = recentUserChallenges[0]?.created_at;
      const hourlyResetTargetIso = oldestChallengeCreatedAt
        ? new Date(
            Date.parse(String(oldestChallengeCreatedAt)) + 60 * 60 * 1000
          ).toISOString()
        : null;
      const retryAfterSeconds = Math.max(
        60,
        calculateRemainingSecondsFromIso(
          hourlyResetTargetIso,
          currentNowMilliseconds
        )
      );
      const retryAfterMinutes = Math.ceil(retryAfterSeconds / 60);

      return NextResponse.json(
        {
          success: false,
          error: `You have generated the maximum number of verification codes for this hour. Please try again in about ${retryAfterMinutes} ${retryAfterMinutes === 1 ? "minute" : "minutes"}.`,
          retryAfterSeconds,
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

    // Supersede previous pending challenges for this Clerk user
    await supabaseAdminClient
      .from("verification_challenges")
      .update({ challenge_status: "superseded" })
      .eq("clerk_user_id", clerkUserId)
      .eq("challenge_status", "pending");

    const verificationCode = generateAccountVerificationCode();
    const expiresAtIso = new Date(
      currentNowMilliseconds + VERIFICATION_CODE_EXPIRY_MINUTES * 60 * 1000
    ).toISOString();

    const { data: createdChallenge, error: challengeInsertError } =
      await supabaseAdminClient
        .from("verification_challenges")
        .insert({
          clerk_user_id: clerkUserId,
          chesscom_username: chesscomUsername,
          verification_code: verificationCode,
          challenge_status: "pending",
          expires_at: expiresAtIso,
        })
        .select("id, verification_code, created_at, expires_at")
        .single();

    if (challengeInsertError || !createdChallenge) {
      console.error(
        "Verification challenge insert failed:",
        challengeInsertError
      );
      return NextResponse.json(
        {
          success: false,
          error: "Could not generate a verification code. Please retry.",
        },
        { status: 500, headers: corsHeaders }
      );
    }

    return NextResponse.json(
      {
        success: true,
        reusedExistingChallenge: false,
        challengeId: Number(createdChallenge.id),
        verificationCode: String(createdChallenge.verification_code),
        createdAt: String(createdChallenge.created_at ?? serverNowIso),
        expiresAt: String(createdChallenge.expires_at),
        serverNow: serverNowIso,
        attemptCount: 0,
        maxAttempts: VERIFICATION_MAX_ATTEMPTS_PER_CHALLENGE,
        nextVerifyAvailableAt: null,
        lastObservedLocation: null,
        chesscomProfilePreview: {
          username: displayUsername,
          avatarUrl: chesscomProfile.avatar ?? null,
          profileUrl: resolvedProfileUrl,
        },
      },
      { status: 200, headers: corsHeaders }
    );
  } catch (requestError) {
    console.error("Verification start error:", requestError);
    return NextResponse.json(
      {
        success: false,
        error: "Unable to process verification request. Please try again.",
      },
      { status: 500, headers: corsHeaders }
    );
  }
}
