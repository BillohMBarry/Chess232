import "server-only";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { isSupabaseAdminConfigured } from "@/lib/config/environment";
import {
  ADMIN_SUPABASE_REQUEST_TIMEOUT_MILLISECONDS,
  createTimeoutAwareSupabaseFetch,
} from "@/lib/supabase/fetchWithTimeout";

export function createAdminSupabaseServerClient(): SupabaseClient {
  if (!isSupabaseAdminConfigured()) {
    throw new Error(
      "Supabase admin environment variables (NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY) are not configured."
    );
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const supabaseSecretKey = process.env.SUPABASE_SECRET_KEY!;

  return createClient(supabaseUrl, supabaseSecretKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
    global: {
      fetch: createTimeoutAwareSupabaseFetch(
        ADMIN_SUPABASE_REQUEST_TIMEOUT_MILLISECONDS
      ),
    },
  });
}
