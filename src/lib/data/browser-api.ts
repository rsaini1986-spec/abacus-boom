"use client";

import {
  AnalyticsSnapshot,
  HouseholdSnapshot,
  NewPracticeSessionPayload,
  StoredPracticeSession,
} from "@/lib/data/contracts";

type HouseholdResponse = {
  authenticated: boolean;
  household: HouseholdSnapshot | null;
};

type AnalyticsResponse = {
  analytics: AnalyticsSnapshot;
  sessions: StoredPracticeSession[];
};

type RegisterParentInput = {
  parentName: string;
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

async function parseJsonResponse<T>(response: Response) {
  const payload = (await response.json()) as T & { error?: string };
  if (!response.ok) {
    throw new Error(payload.error ?? "Request failed.");
  }

  return payload;
}

export async function fetchHousehold() {
  const response = await fetch("/api/me", {
    cache: "no-store",
  });

  return parseJsonResponse<HouseholdResponse>(response);
}

export async function fetchAnalytics() {
  const response = await fetch("/api/analytics", {
    cache: "no-store",
  });

  return parseJsonResponse<AnalyticsResponse>(response);
}

export async function registerParent(input: RegisterParentInput) {
  const response = await fetch("/api/auth/register", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(input),
  });

  return parseJsonResponse<HouseholdResponse>(response);
}

export async function loginParent(input: LoginParentInput) {
  const response = await fetch("/api/auth/login", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(input),
  });

  return parseJsonResponse<HouseholdResponse>(response);
}

export async function logoutParent() {
  const response = await fetch("/api/auth/logout", {
    method: "POST",
  });

  return parseJsonResponse<{ ok: boolean }>(response);
}

export async function savePracticeSession(payload: NewPracticeSessionPayload) {
  const response = await fetch("/api/practice/session", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  return parseJsonResponse<{ ok: boolean; sessionId: string }>(response);
}
