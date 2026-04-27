import { NextRequest, NextResponse } from "next/server";
import { loginParent } from "@/lib/server/app-repository";
import { getSessionCookieOptions } from "@/lib/server/auth";
import { loginSupabaseParentAccount } from "@/lib/server/supabase-auth";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const body = (await request.json()) as {
    email?: string;
    password?: string;
  };

  if (!body.email?.trim() || !body.password) {
    return NextResponse.json(
      {
        error: "Email and password are required.",
      },
      { status: 400 },
    );
  }

  try {
    if (isSupabaseConfigured()) {
      const household = await loginSupabaseParentAccount({
        email: body.email,
        password: body.password,
      });

      if (!household) {
        throw new Error("Unable to sign in.");
      }

      return NextResponse.json({
        authenticated: true,
        household,
      });
    }

    const result = loginParent({
      email: body.email,
      password: body.password,
    });

    const response = NextResponse.json({
      authenticated: true,
      household: result.household,
    });
    response.cookies.set("abacus_bloom_session", result.sessionToken, getSessionCookieOptions(result.sessionExpiresAt));
    return response;
  } catch (error) {
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Unable to sign in.",
      },
      { status: 400 },
    );
  }
}
