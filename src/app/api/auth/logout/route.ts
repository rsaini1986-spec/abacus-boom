import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { logoutParent } from "@/lib/server/app-repository";
import { SESSION_COOKIE_NAME } from "@/lib/server/auth";
import { logoutSupabaseParentAccount } from "@/lib/server/supabase-auth";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export const runtime = "nodejs";

export async function POST() {
  if (isSupabaseConfigured()) {
    await logoutSupabaseParentAccount();
    return NextResponse.json({ ok: true });
  }

  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  logoutParent(token);

  const response = NextResponse.json({ ok: true });
  response.cookies.set(SESSION_COOKIE_NAME, "", {
    path: "/",
    httpOnly: true,
    expires: new Date(0),
  });
  return response;
}
