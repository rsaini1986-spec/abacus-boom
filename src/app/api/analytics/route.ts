import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  getHouseholdForSessionToken,
  listSessionsForSessionToken,
  summarizeAnalyticsForSessionToken,
} from "@/lib/server/app-repository";
import { SESSION_COOKIE_NAME } from "@/lib/server/auth";
import { getSupabaseAuthenticatedUserId } from "@/lib/server/supabase-auth";
import {
  getSupabaseHouseholdForUserId,
  listSupabaseSessionsForUserId,
  summarizeSupabaseAnalyticsForUserId,
} from "@/lib/server/supabase-app-repository";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export const runtime = "nodejs";

export async function GET() {
  if (isSupabaseConfigured()) {
    const userId = await getSupabaseAuthenticatedUserId();
    const household = userId ? await getSupabaseHouseholdForUserId(userId) : null;

    if (!household || !userId) {
      return NextResponse.json(
        {
          error: "Sign in to view analytics.",
        },
        { status: 401 },
      );
    }

    return NextResponse.json({
      analytics: await summarizeSupabaseAnalyticsForUserId(userId),
      sessions: await listSupabaseSessionsForUserId(userId),
    });
  }

  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const household = getHouseholdForSessionToken(token);

  if (!household) {
    return NextResponse.json(
      {
        error: "Sign in to view analytics.",
      },
      { status: 401 },
    );
  }

  return NextResponse.json({
    analytics: summarizeAnalyticsForSessionToken(token),
    sessions: listSessionsForSessionToken(token),
  });
}
