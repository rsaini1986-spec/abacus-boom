const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ?? "";
const supabasePublishableKey =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() ??
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ??
  "";
const supabaseServerKey =
  process.env.SUPABASE_SECRET_KEY?.trim() ??
  process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ??
  "";

export function hasSupabaseBrowserConfig() {
  return Boolean(supabaseUrl && supabasePublishableKey);
}

export function isSupabaseConfigured() {
  return Boolean(supabaseUrl && supabasePublishableKey && supabaseServerKey);
}

export function getSupabaseUrl() {
  return supabaseUrl;
}

export function getSupabasePublishableKey() {
  return supabasePublishableKey;
}

export function getSupabaseServerKey() {
  return supabaseServerKey;
}

export function requireSupabaseUrl() {
  if (!supabaseUrl) {
    throw new Error("NEXT_PUBLIC_SUPABASE_URL is not configured.");
  }

  return supabaseUrl;
}

export function requireSupabasePublishableKey() {
  if (!supabasePublishableKey) {
    throw new Error(
      "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY or NEXT_PUBLIC_SUPABASE_ANON_KEY is not configured.",
    );
  }

  return supabasePublishableKey;
}

export function requireSupabaseServerKey() {
  if (!supabaseServerKey) {
    throw new Error(
      "SUPABASE_SECRET_KEY or SUPABASE_SERVICE_ROLE_KEY is not configured.",
    );
  }

  return supabaseServerKey;
}
