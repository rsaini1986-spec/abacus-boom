"use client";

import { createBrowserClient } from "@supabase/ssr";
import { requireSupabasePublishableKey, requireSupabaseUrl } from "@/lib/supabase/config";

let browserClient: ReturnType<typeof createBrowserClient> | null = null;

export function createClient() {
  if (!browserClient) {
    browserClient = createBrowserClient(
      requireSupabaseUrl(),
      requireSupabasePublishableKey(),
    );
  }

  return browserClient;
}
