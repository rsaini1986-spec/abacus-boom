import "server-only";

import { normalizeEmail } from "@/lib/server/auth";
import {
  createSupabaseParentProfile,
  getSupabaseHouseholdForUserId,
  writeSupabaseAuditLog,
} from "@/lib/server/supabase-app-repository";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient as createServerClient } from "@/lib/supabase/server";

type RegisterParentInput = {
  fullName: string;
  email: string;
  password: string;
  country: string;
  childName: string;
  childAge: number | null;
  childPhotoDataUrl: string | null;
};

type LoginParentInput = {
  email: string;
  password: string;
};

function getErrorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}

export async function getSupabaseAuthenticatedUserId() {
  const supabase = await createServerClient();
  const { data, error } = await supabase.auth.getClaims();

  if (error) {
    return null;
  }

  const subject = data?.claims?.sub;
  return typeof subject === "string" && subject.length > 0 ? subject : null;
}

export async function registerSupabaseParentAccount(input: RegisterParentInput) {
  const admin = createAdminClient();
  const email = normalizeEmail(input.email);
  let createdUserId: string | null = null;

  try {
    const { data: existingProfile, error: existingProfileError } = await admin
      .from("users")
      .select("id")
      .eq("email", email)
      .maybeSingle();

    if (existingProfileError) {
      throw new Error(existingProfileError.message);
    }

    if (existingProfile) {
      throw new Error("An account with that email already exists.");
    }

    const { data, error } = await admin.auth.admin.createUser({
      email,
      password: input.password,
      email_confirm: true,
      user_metadata: {
        role: "parent",
      },
    });

    if (error || !data.user) {
      throw new Error(error?.message ?? "Unable to create the account.");
    }

    createdUserId = data.user.id;
    await createSupabaseParentProfile(createdUserId, {
      ...input,
      email,
    });

    const supabase = await createServerClient();
    const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
      email,
      password: input.password,
    });

    if (signInError || !signInData.user) {
      throw new Error(signInError?.message ?? "Account created, but automatic sign in failed.");
    }

    return await getSupabaseHouseholdForUserId(signInData.user.id);
  } catch (error) {
    if (createdUserId) {
      await admin.auth.admin.deleteUser(createdUserId);
    }

    throw new Error(getErrorMessage(error, "Unable to create the account."));
  }
}

export async function loginSupabaseParentAccount(input: LoginParentInput) {
  const supabase = await createServerClient();
  const email = normalizeEmail(input.email);
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password: input.password,
  });

  if (error || !data.user) {
    throw new Error(error?.message ?? "Email or password is incorrect.");
  }

  await writeSupabaseAuditLog(data.user.id, "parent", "login", "user", data.user.id, {});
  return await getSupabaseHouseholdForUserId(data.user.id);
}

export async function logoutSupabaseParentAccount() {
  const supabase = await createServerClient();
  const { error } = await supabase.auth.signOut();

  if (error && error.name !== "AuthSessionMissingError") {
    throw new Error(error.message);
  }
}
