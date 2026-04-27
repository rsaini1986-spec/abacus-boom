import "server-only";

import { createClient } from "@supabase/supabase-js";
import { requireSupabaseServerKey, requireSupabaseUrl } from "@/lib/supabase/config";

export function createAdminClient() {
  return createClient(requireSupabaseUrl(), requireSupabaseServerKey(), {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
