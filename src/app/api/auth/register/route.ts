import { NextRequest, NextResponse } from "next/server";
import { registerParent } from "@/lib/server/app-repository";
import { isSupportedCountry } from "@/lib/profile/localization";
import { getSessionCookieOptions } from "@/lib/server/auth";
import { registerSupabaseParentAccount } from "@/lib/server/supabase-auth";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const body = (await request.json()) as {
    childAge?: number | null;
    childName?: string;
    childPhotoDataUrl?: string | null;
    country?: string;
    email?: string;
    parentName?: string;
    password?: string;
  };

  const fullName = body.parentName?.trim() ?? "";
  const email = body.email?.trim() ?? "";
  const password = body.password ?? "";
  const childName = body.childName?.trim() ?? "";
  const childAge = body.childAge ?? null;
  const country = body.country?.trim() ?? "";
  const childPhotoDataUrl = body.childPhotoDataUrl ?? null;

  if (!fullName || !email || !password || !childName || !country) {
    return NextResponse.json(
      {
        error: "Parent name, email, password, country, and child name are required.",
      },
      { status: 400 },
    );
  }

  if (!isSupportedCountry(country)) {
    return NextResponse.json(
      {
        error: "Please choose a supported country from the list.",
      },
      { status: 400 },
    );
  }

  if (password.length < 8) {
    return NextResponse.json(
      {
        error: "Please use a password with at least 8 characters.",
      },
      { status: 400 },
    );
  }

  if (childPhotoDataUrl && (!childPhotoDataUrl.startsWith("data:image/") || childPhotoDataUrl.length > 1_500_000)) {
    return NextResponse.json(
      {
        error: "Please upload a smaller image file for the child profile photo.",
      },
      { status: 400 },
    );
  }

  try {
    if (isSupabaseConfigured()) {
      const household = await registerSupabaseParentAccount({
        fullName,
        email,
        password,
        country,
        childName,
        childAge: typeof childAge === "number" ? childAge : null,
        childPhotoDataUrl: typeof childPhotoDataUrl === "string" ? childPhotoDataUrl : null,
      });

      if (!household) {
        throw new Error("Unable to create the account.");
      }

      return NextResponse.json({
        authenticated: true,
        household,
      });
    }

    const result = registerParent({
      fullName,
      email,
      password,
      country,
      childName,
      childAge: typeof childAge === "number" ? childAge : null,
      childPhotoDataUrl: typeof childPhotoDataUrl === "string" ? childPhotoDataUrl : null,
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
        error: error instanceof Error ? error.message : "Unable to create the account.",
      },
      { status: 400 },
    );
  }
}
