import "server-only";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { isSupabasePublicConfigured } from "@/lib/config/environment";
import {
  PUBLIC_SUPABASE_REQUEST_TIMEOUT_MILLISECONDS,
  createTimeoutAwareSupabaseFetch,
} from "@/lib/supabase/fetchWithTimeout";

export function createPublicSupabaseServerClient(): SupabaseClient | null {
  if (!isSupabasePublicConfigured()) {
    return null;
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const supabasePublishableKey =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;

  return createClient(supabaseUrl, supabasePublishableKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
    global: {
      fetch: createTimeoutAwareSupabaseFetch(
        PUBLIC_SUPABASE_REQUEST_TIMEOUT_MILLISECONDS
      ),
    },
  });
}
