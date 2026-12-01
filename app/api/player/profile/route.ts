import { auth } from "@clerk/nextjs/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { isSupabaseAdminConfigured } from "@/lib/config/environment";
import {
  buildCorsHeadersForRequest,
  isRequestOriginAllowed,
} from "@/lib/security/requestOriginGuard";
import {
  extractValidationFieldErrors,
  updatePlayerProfileSchema,
} from "@/lib/validation/playerSchemas";
import { createAdminSupabaseServerClient } from "@/lib/supabase/adminServerClient";

// eslint-disable-next-line @clerk/next/require-auth-protection -- CORS preflight requests do not carry auth credentials and return no protected data.
export async function OPTIONS(request: NextRequest) {
  const originHeader = request.headers.get("origin");
  return new NextResponse(null, {
    status: 204,
    headers: buildCorsHeadersForRequest(originHeader, "PATCH, OPTIONS"),
  });
}

export async function PATCH(request: NextRequest) {
  const { userId } = await auth();
  if (!userId) {
    const unauthenticatedOriginHeader = request.headers.get("origin");
    const unauthenticatedCorsHeaders = buildCorsHeadersForRequest(
      unauthenticatedOriginHeader,
      "PATCH, OPTIONS"
    );
    return NextResponse.json(
      { success: false, error: "You must be signed in to update your profile." },
      { status: 401, headers: unauthenticatedCorsHeaders }
    );
  }

  const clerkUserId = userId;
  const originHeader = request.headers.get("origin");
  const corsHeaders = buildCorsHeadersForRequest(
    originHeader,
    "PATCH, OPTIONS"
  );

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
    const rawRequestBody = await request.json();
    const validationResult = updatePlayerProfileSchema.safeParse(rawRequestBody);

    if (!validationResult.success) {
      return NextResponse.json(
        {
          success: false,
          error: "Please correct the highlighted profile fields.",
          fieldErrors: extractValidationFieldErrors(validationResult.error),
        },
        { status: 400, headers: corsHeaders }
      );
    }

    const { fullName, city, regionType } = validationResult.data;
    const supabaseAdminClient = createAdminSupabaseServerClient();

    const { data: updatedPlayerRow, error: profileUpdateError } =
      await supabaseAdminClient
        .from("players")
        .update({
          full_name: fullName,
          city,
          region_type: regionType,
        })
        .eq("clerk_user_id", clerkUserId)
        .select("chesscom_username, full_name, city, region_type")
        .maybeSingle();

    if (profileUpdateError || !updatedPlayerRow) {
      return NextResponse.json(
        {
          success: false,
          error: "No Chess232 player profile found for your account.",
        },
        { status: 404, headers: corsHeaders }
      );
    }

    const chesscomUsername = String(updatedPlayerRow.chesscom_username);
    revalidateTag("leaderboard", "max");
    revalidateTag(`player:${chesscomUsername}`, "max");
    revalidatePath("/");
    revalidatePath("/leaderboard");
    revalidatePath(`/players/${chesscomUsername}`);

    return NextResponse.json(
      {
        success: true,
        profile: {
          chesscomUsername,
          fullName: String(updatedPlayerRow.full_name),
          city: String(updatedPlayerRow.city),
          regionType: updatedPlayerRow.region_type,
        },
      },
      { status: 200, headers: corsHeaders }
    );
  } catch (profileUpdateException) {
    console.error("Player profile update error:", profileUpdateException);
    return NextResponse.json(
      { success: false, error: "Could not save your profile changes." },
      { status: 500, headers: corsHeaders }
    );
  }
}
