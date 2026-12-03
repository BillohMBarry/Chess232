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
import { createAdminSupabaseServerClient } from "@/lib/supabase/adminServerClient";
import { synchronizePlayerFromChesscom } from "@/lib/chesscom/syncPlayerService";

const MANUAL_SYNC_COOLDOWN_MINUTES = 60;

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
      { success: false, error: "Sign in to synchronize your Chess.com stats." },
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
        error: "Database credentials are not configured yet.",
      },
      { status: 503, headers: corsHeaders }
    );
  }

  try {
    const supabaseAdminClient = createAdminSupabaseServerClient();
    const { data: playerRow } = await supabaseAdminClient
      .from("players")
      .select("id, chesscom_username, account_status, last_manual_sync_at")
      .eq("clerk_user_id", clerkUserId)
      .maybeSingle();

    if (!playerRow || playerRow.account_status !== "verified") {
      return NextResponse.json(
        {
          success: false,
          error: "Only verified Chess232 members can trigger a manual sync.",
        },
        { status: 403, headers: corsHeaders }
      );
    }

    if (playerRow.last_manual_sync_at) {
      const elapsedMinutes =
        (Date.now() - new Date(playerRow.last_manual_sync_at).getTime()) / 60000;
      if (elapsedMinutes < MANUAL_SYNC_COOLDOWN_MINUTES) {
        const remainingMinutes = Math.ceil(
          MANUAL_SYNC_COOLDOWN_MINUTES - elapsedMinutes
        );
        return NextResponse.json(
          {
            success: false,
            error: `Manual sync is available once per hour. Try again in ${remainingMinutes} ${remainingMinutes === 1 ? "minute" : "minutes"}.`,
          },
          { status: 429, headers: corsHeaders }
        );
      }
    }

    const chesscomUsername = String(playerRow.chesscom_username);
    const syncSummary = await synchronizePlayerFromChesscom(
      Number(playerRow.id),
      chesscomUsername,
      {
        maxMonthsToImport: 2,
        triggerSource: "manual_player",
        bypassProfileCache: true,
      }
    );

    revalidateTag("leaderboard", "max");
    revalidateTag("community-stats", "max");
    revalidateTag(`player:${chesscomUsername}`, "max");
    revalidatePath("/");
    revalidatePath("/leaderboard");
    revalidatePath(`/players/${chesscomUsername}`);

    posthogLogger?.emit({
      body: "manual player sync completed",
      severityNumber: SeverityNumber.INFO,
      attributes: {
        event: "manual_player_sync_completed",
        games_imported_count: syncSummary.gamesImportedCount,
        import_months: 2,
      },
    });
    after(async () => {
      await flushPostHogLogs();
    });

    return NextResponse.json(
      {
        success: true,
        syncedAt: syncSummary.syncedAtIso,
        gamesImportedCount: syncSummary.gamesImportedCount,
      },
      { status: 200, headers: corsHeaders }
    );
  } catch (manualSyncError) {
    console.error("Manual player sync error:", manualSyncError);
    return NextResponse.json(
      { success: false, error: "Could not synchronize with Chess.com right now. Please try again later." },
      { status: 500, headers: corsHeaders }
    );
  }
}
