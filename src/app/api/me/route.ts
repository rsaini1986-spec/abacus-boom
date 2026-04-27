import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getHouseholdForSessionToken } from "@/lib/server/app-repository";
import { SESSION_COOKIE_NAME } from "@/lib/server/auth";
import { getSupabaseAuthenticatedUserId } from "@/lib/server/supabase-auth";
import { getSupabaseHouseholdForUserId } from "@/lib/server/supabase-app-repository";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export const runtime = "nodejs";

export async function GET() {
  if (isSupabaseConfigured()) {
    const userId = await getSupabaseAuthenticatedUserId();
    const household = userId ? await getSupabaseHouseholdForUserId(userId) : null;

    return NextResponse.json({
      authenticated: Boolean(household),
      household,
    });
  }

  const cookieStore = await cookies();
  const household = getHouseholdForSessionToken(cookieStore.get(SESSION_COOKIE_NAME)?.value);

  return NextResponse.json({
    authenticated: Boolean(household),
    household,
  });
}
