import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { savePracticeSessionForSessionToken } from "@/lib/server/app-repository";
import { SESSION_COOKIE_NAME } from "@/lib/server/auth";
import { NewPracticeSessionPayload } from "@/lib/data/contracts";
import { getSupabaseAuthenticatedUserId } from "@/lib/server/supabase-auth";
import { saveSupabasePracticeSessionForUserId } from "@/lib/server/supabase-app-repository";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const payload = (await request.json()) as Partial<NewPracticeSessionPayload>;

  if (!payload.config || !payload.summary || !payload.answers || !payload.startedAt || !payload.completedAt) {
    return NextResponse.json(
      {
        error: "Practice payload is incomplete.",
      },
      { status: 400 },
    );
  }

  try {
    if (isSupabaseConfigured()) {
      const userId = await getSupabaseAuthenticatedUserId();

      if (!userId) {
        return NextResponse.json(
          {
            error: "Sign in before saving practice data.",
          },
          { status: 401 },
        );
      }

      const sessionId = await saveSupabasePracticeSessionForUserId(
        userId,
        payload as NewPracticeSessionPayload,
      );

      return NextResponse.json({
        ok: true,
        sessionId,
      });
    }

    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    const sessionId = savePracticeSessionForSessionToken(token, payload as NewPracticeSessionPayload);
    return NextResponse.json({
      ok: true,
      sessionId,
    });
  } catch (error) {
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Unable to save the session.",
      },
      { status: 400 },
    );
  }
}
