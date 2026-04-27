"use client";

import Link from "next/link";
import { ChangeEvent, FormEvent, useEffect, useState } from "react";
import { DashboardShell } from "@/components/dashboard-shell";
import { ParentAnalyticsPreview } from "@/components/parent-analytics-preview";
import { ProfileAvatar } from "@/components/profile-avatar";
import {
  fetchAnalytics,
  fetchHousehold,
  loginParent,
  logoutParent,
  registerParent,
} from "@/lib/data/browser-api";
import { AnalyticsSnapshot, HouseholdSnapshot, StoredPracticeSession } from "@/lib/data/contracts";
import {
  countryOptions,
  formatCurrencyLabel,
  getCurrencyForCountry,
} from "@/lib/profile/localization";
import { getVoiceStyleLabel } from "@/lib/voice/voice-style";

function formatTopic(topic: string) {
  return topic
    .split("_")
    .map((part) => `${part.slice(0, 1).toUpperCase()}${part.slice(1)}`)
    .join(" ");
}

function formatDuration(durationMs: number) {
  const totalSeconds = Math.max(1, Math.round(durationMs / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

const emptyAnalytics: AnalyticsSnapshot = {
  totalSessions: 0,
  averageAccuracy: 0,
  bestTopic: "addition_subtraction",
  latestSessions: [],
};

function readFileAsDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
        return;
      }

      reject(new Error("Unable to load the selected photo."));
    };
    reader.onerror = () => reject(new Error("Unable to load the selected photo."));
    reader.readAsDataURL(file);
  });
}

export function ParentDashboardClient() {
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [mode, setMode] = useState<"register" | "login">("register");
  const [error, setError] = useState("");
  const [household, setHousehold] = useState<HouseholdSnapshot | null>(null);
  const [analytics, setAnalytics] = useState<AnalyticsSnapshot>(emptyAnalytics);
  const [sessions, setSessions] = useState<StoredPracticeSession[]>([]);
  const [registerForm, setRegisterForm] = useState({
    parentName: "",
    email: "",
    password: "",
    country: "",
    childName: "",
    childAge: "",
    childPhotoDataUrl: null as string | null,
    childPhotoName: "",
  });
  const [loginForm, setLoginForm] = useState({
    email: "",
    password: "",
  });
  const selectedCurrency = registerForm.country ? getCurrencyForCountry(registerForm.country) : null;

  async function loadDashboard() {
    setLoading(true);
    setError("");
    try {
      const householdResponse = await fetchHousehold();
      if (!householdResponse.authenticated || !householdResponse.household) {
        setHousehold(null);
        setAnalytics(emptyAnalytics);
        setSessions([]);
        return;
      }

      const analyticsResponse = await fetchAnalytics();
      setHousehold(householdResponse.household);
      setAnalytics(analyticsResponse.analytics);
      setSessions(analyticsResponse.sessions);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load the dashboard.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadDashboard();
  }, []);

  async function handleChildPhotoChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) {
      setRegisterForm((current) => ({
        ...current,
        childPhotoDataUrl: null,
        childPhotoName: "",
      }));
      return;
    }

    if (!file.type.startsWith("image/")) {
      setError("Please choose an image file for the child profile photo.");
      return;
    }

    if (file.size > 1_000_000) {
      setError("Please upload a child profile photo smaller than 1 MB.");
      return;
    }

    try {
      const dataUrl = await readFileAsDataUrl(file);
      setRegisterForm((current) => ({
        ...current,
        childPhotoDataUrl: dataUrl,
        childPhotoName: file.name,
      }));
      setError("");
    } catch (photoError) {
      setError(photoError instanceof Error ? photoError.message : "Unable to load the child photo.");
    }
  }

  async function handleRegister(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError("");

    try {
      await registerParent({
        parentName: registerForm.parentName,
        email: registerForm.email,
        password: registerForm.password,
        country: registerForm.country,
        childName: registerForm.childName,
        childAge: registerForm.childAge ? Number(registerForm.childAge) : null,
        childPhotoDataUrl: registerForm.childPhotoDataUrl,
      });
      setRegisterForm({
        parentName: "",
        email: "",
        password: "",
        country: "",
        childName: "",
        childAge: "",
        childPhotoDataUrl: null,
        childPhotoName: "",
      });
      await loadDashboard();
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Unable to create the account.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError("");

    try {
      await loginParent(loginForm);
      await loadDashboard();
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Unable to sign in.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleLogout() {
    setSubmitting(true);
    setError("");
    try {
      await logoutParent();
      await loadDashboard();
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Unable to sign out.");
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <DashboardShell
        title="Parent Dashboard"
        subtitle="Loading the saved household, child profile, and practice analytics from SQLite."
      >
        <div className="glass-card rounded-[32px] p-6 text-sm text-[var(--muted)]">
          Preparing the parent dashboard...
        </div>
      </DashboardShell>
    );
  }

  if (!household?.parent) {
    return (
      <DashboardShell
        title="Parent Dashboard"
        subtitle="Create the household locally on this machine, then the child dashboard and practice history will persist across app restarts."
      >
        <section className="grid gap-6 lg:grid-cols-2">
          <form onSubmit={handleRegister} className="glass-card rounded-[32px] p-6">
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[var(--primary-strong)]">
              Create Household
            </p>
            <h2 className="mt-3 text-2xl font-semibold tracking-tight">Register parent and first child</h2>
            <div className="mt-6 grid gap-4">
              <input
                value={registerForm.parentName}
                onChange={(event) =>
                  setRegisterForm((current) => ({
                    ...current,
                    parentName: event.target.value,
                  }))
                }
                className="rounded-[18px] border border-[var(--border)] bg-white/90 px-4 py-3 outline-none"
                placeholder="Parent name"
              />
              <input
                value={registerForm.email}
                onChange={(event) =>
                  setRegisterForm((current) => ({
                    ...current,
                    email: event.target.value,
                  }))
                }
                className="rounded-[18px] border border-[var(--border)] bg-white/90 px-4 py-3 outline-none"
                placeholder="Email"
                type="email"
              />
              <label className="grid gap-2 text-sm text-[var(--muted)]">
                Country
                <select
                  value={registerForm.country}
                  onChange={(event) =>
                    setRegisterForm((current) => ({
                      ...current,
                      country: event.target.value,
                    }))
                  }
                  className="rounded-[18px] border border-[var(--border)] bg-white/90 px-4 py-3 text-[var(--foreground)] outline-none"
                >
                  <option value="">Select a country</option>
                  {countryOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
              <input
                value={
                  selectedCurrency
                    ? `${selectedCurrency.currencyCode} - ${selectedCurrency.currencyName}`
                    : "Select a country to set the billing currency"
                }
                className="rounded-[18px] border border-[var(--border)] bg-[rgba(15,143,111,0.06)] px-4 py-3 text-[var(--foreground)] outline-none"
                placeholder="Billing currency"
                readOnly
              />
              <input
                value={registerForm.password}
                onChange={(event) =>
                  setRegisterForm((current) => ({
                    ...current,
                    password: event.target.value,
                  }))
                }
                className="rounded-[18px] border border-[var(--border)] bg-white/90 px-4 py-3 outline-none"
                placeholder="Password"
                type="password"
              />
              <input
                value={registerForm.childName}
                onChange={(event) =>
                  setRegisterForm((current) => ({
                    ...current,
                    childName: event.target.value,
                  }))
                }
                className="rounded-[18px] border border-[var(--border)] bg-white/90 px-4 py-3 outline-none"
                placeholder="Child name"
              />
              <input
                value={registerForm.childAge}
                onChange={(event) =>
                  setRegisterForm((current) => ({
                    ...current,
                    childAge: event.target.value,
                  }))
                }
                className="rounded-[18px] border border-[var(--border)] bg-white/90 px-4 py-3 outline-none"
                placeholder="Child age"
                type="number"
              />
              <div className="rounded-[24px] bg-white/80 p-4">
                <p className="text-sm font-semibold text-[var(--foreground)]">Optional child photograph</p>
                <p className="mt-2 text-sm leading-6 text-[var(--muted)]">
                  Add a small profile picture so the child dashboard feels personalized.
                </p>
                <div className="mt-4 flex flex-wrap items-center gap-4">
                  <ProfileAvatar
                    name={registerForm.childName || "Child"}
                    photoDataUrl={registerForm.childPhotoDataUrl}
                    sizeClassName="h-20 w-20"
                    textClassName="text-xl"
                  />
                  <div className="min-w-[220px] flex-1">
                    <input
                      accept="image/png,image/jpeg,image/webp,image/gif"
                      className="block w-full text-sm text-[var(--muted)] file:mr-4 file:rounded-full file:border-0 file:bg-[var(--primary)] file:px-4 file:py-2 file:font-semibold file:text-white"
                      onChange={handleChildPhotoChange}
                      type="file"
                    />
                    <p className="mt-2 text-xs leading-5 text-[var(--muted)]">
                      Optional. PNG, JPG, WEBP, or GIF up to 1 MB.
                    </p>
                    {registerForm.childPhotoName ? (
                      <p className="mt-2 text-sm text-[var(--foreground)]">
                        Selected: {registerForm.childPhotoName}
                      </p>
                    ) : null}
                  </div>
                  {registerForm.childPhotoDataUrl ? (
                    <button
                      type="button"
                      onClick={() =>
                        setRegisterForm((current) => ({
                          ...current,
                          childPhotoDataUrl: null,
                          childPhotoName: "",
                        }))
                      }
                      className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-[var(--foreground)]"
                    >
                      Remove photo
                    </button>
                  ) : null}
                </div>
              </div>
            </div>
            <button
              disabled={submitting}
              className="mt-6 rounded-full bg-[var(--primary)] px-5 py-3 text-sm font-semibold text-white disabled:opacity-60"
            >
              {submitting ? "Creating..." : "Create local household"}
            </button>
          </form>

          <form onSubmit={handleLogin} className="glass-card rounded-[32px] p-6">
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[var(--primary-strong)]">
              Sign In
            </p>
            <h2 className="mt-3 text-2xl font-semibold tracking-tight">Use an existing parent account</h2>
            <div className="mt-6 grid gap-4">
              <input
                value={loginForm.email}
                onChange={(event) =>
                  setLoginForm((current) => ({
                    ...current,
                    email: event.target.value,
                  }))
                }
                className="rounded-[18px] border border-[var(--border)] bg-white/90 px-4 py-3 outline-none"
                placeholder="Email"
                type="email"
              />
              <input
                value={loginForm.password}
                onChange={(event) =>
                  setLoginForm((current) => ({
                    ...current,
                    password: event.target.value,
                  }))
                }
                className="rounded-[18px] border border-[var(--border)] bg-white/90 px-4 py-3 outline-none"
                placeholder="Password"
                type="password"
              />
            </div>
            <button
              disabled={submitting}
              className="mt-6 rounded-full bg-[var(--secondary)] px-5 py-3 text-sm font-semibold text-[#6f4600] disabled:opacity-60"
            >
              {submitting ? "Signing in..." : "Sign in"}
            </button>

            <div className="mt-6 rounded-[22px] bg-white/80 p-4 text-sm text-[var(--muted)]">
              Parent profiles and sessions are stored in a local SQLite file, so this setup remains
              vendor-neutral and works after app restarts.
            </div>
          </form>
        </section>

        {error ? (
          <div className="glass-card mt-6 rounded-[24px] p-4 text-sm text-[var(--accent)]">{error}</div>
        ) : null}

        <div className="glass-card mt-6 rounded-[32px] p-6">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMode("register")}
              className={`rounded-full px-4 py-2 text-sm font-semibold ${
                mode === "register" ? "bg-[var(--primary)] text-white" : "bg-white/80 text-[var(--foreground)]"
              }`}
            >
              Register
            </button>
            <button
              onClick={() => setMode("login")}
              className={`rounded-full px-4 py-2 text-sm font-semibold ${
                mode === "login" ? "bg-[var(--primary)] text-white" : "bg-white/80 text-[var(--foreground)]"
              }`}
            >
              Login
            </button>
          </div>
          <p className="mt-4 text-sm text-[var(--muted)]">
            You can use either form above. The selected tab is just a quick visual cue for the next
            action you want to take.
          </p>
        </div>
      </DashboardShell>
    );
  }

  const latestSession = sessions[0];

  return (
    <DashboardShell
      title="Parent Dashboard"
      subtitle="This dashboard now reads from the local SQLite-backed repository, so practice history survives browser refreshes and app restarts."
    >
      {error ? (
        <div className="glass-card mb-6 rounded-[24px] p-4 text-sm text-[var(--accent)]">{error}</div>
      ) : null}

      <div className="mb-6 flex flex-wrap gap-3">
        <button
          onClick={handleLogout}
          disabled={submitting}
          className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-[var(--foreground)] disabled:opacity-60"
        >
          Sign out
        </button>
        <Link
          href="/child"
          className="rounded-full bg-[var(--primary)] px-4 py-2 text-sm font-semibold text-white"
        >
          Open child dashboard
        </Link>
        <Link
          href="/admin"
          className="rounded-full bg-[var(--secondary)] px-4 py-2 text-sm font-semibold text-[#6f4600]"
        >
          Open admin catalog
        </Link>
        <Link
          href="/parent/analytics"
          className="rounded-full bg-[rgba(15,143,111,0.12)] px-4 py-2 text-sm font-semibold text-[var(--primary-strong)]"
        >
          Open analytics
        </Link>
      </div>

      <section className="grid gap-5 lg:grid-cols-[0.85fr_1.15fr]">
        <div className="glass-card rounded-[32px] p-6">
          <div className="flex items-center gap-4">
            <ProfileAvatar
              name={household.child?.displayName ?? "Child"}
              photoDataUrl={household.child?.photoDataUrl}
              sizeClassName="h-16 w-16"
            />
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[var(--primary-strong)]">
                {household.child?.displayName ?? "Child"}&apos;s Progress
              </p>
              <p className="mt-1 text-sm text-[var(--muted)]">
                {household.parent.country ?? "Country not set"}{household.child?.age ? ` • Age ${household.child.age}` : ""}
              </p>
            </div>
          </div>
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <div className="rounded-[24px] bg-white/80 p-5">
              <p className="text-sm text-[var(--muted)]">Average accuracy</p>
              <p className="mt-2 text-3xl font-semibold">{analytics.averageAccuracy}%</p>
            </div>
            <div className="rounded-[24px] bg-white/80 p-5">
              <p className="text-sm text-[var(--muted)]">Practice sessions</p>
              <p className="mt-2 text-3xl font-semibold">{analytics.totalSessions}</p>
            </div>
            <div className="rounded-[24px] bg-white/80 p-5">
              <p className="text-sm text-[var(--muted)]">Strongest topic</p>
              <p className="mt-2 text-3xl font-semibold">{formatTopic(analytics.bestTopic)}</p>
            </div>
            <div className="rounded-[24px] bg-white/80 p-5">
              <p className="text-sm text-[var(--muted)]">Latest result</p>
              <p className="mt-2 text-3xl font-semibold">
                {latestSession ? `${latestSession.summary.accuracy}%` : "No data"}
              </p>
            </div>
          </div>
        </div>

        <div className="glass-card rounded-[32px] p-6">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[var(--primary-strong)]">
            Recommended Next Step
          </p>
          <h2 className="mt-4 text-2xl font-semibold tracking-tight">
            {latestSession
              ? `Keep building on ${formatTopic(latestSession.topic)} with ${latestSession.config.totalQuestions} questions next time.`
              : "Start the first practice session to generate progress insights."}
          </h2>
          <p className="mt-4 max-w-2xl text-sm leading-7 text-[var(--muted)]">
            Parent login, child profile, practice analytics, and session history are now all stored
            in the local database instead of the browser only.
          </p>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-[24px] bg-[rgba(15,143,111,0.08)] p-4 text-sm text-[var(--muted)]">
              Sound style: {household.child ? getVoiceStyleLabel(household.child.defaultVoice) : "Indian"}
            </div>
            <div className="rounded-[24px] bg-[rgba(255,204,112,0.22)] p-4 text-sm text-[var(--muted)]">
              Speed: {household.child?.defaultVoiceSpeed ?? 1}x
            </div>
            <div className="rounded-[24px] bg-[rgba(255,139,106,0.1)] p-4 text-sm text-[var(--muted)]">
              Country: {household.parent.country ?? "Not set yet"}
            </div>
            <div className="rounded-[24px] bg-[rgba(15,105,143,0.1)] p-4 text-sm text-[var(--muted)]">
              Billing currency: {formatCurrencyLabel(household.parent.preferredCurrency, household.parent.country)}
            </div>
          </div>
        </div>
      </section>

      <ParentAnalyticsPreview
        analytics={analytics}
        childName={household.child?.displayName ?? "Child"}
        sessions={sessions}
      />

      <section className="glass-card mt-8 rounded-[32px] p-6">
        <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[var(--primary-strong)]">
              Session History
            </p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight">Recent activity</h2>
          </div>
          <p className="text-sm text-[var(--muted)]">Loaded from the SQLite practice ledger.</p>
        </div>
        <div className="mt-6 overflow-hidden rounded-[24px] border border-[var(--border)]">
          <table className="w-full border-collapse bg-white/80 text-left">
            <thead>
              <tr className="text-sm text-[var(--muted)]">
                <th className="px-4 py-3 font-medium">Topic</th>
                <th className="px-4 py-3 font-medium">Score</th>
                <th className="px-4 py-3 font-medium">Accuracy</th>
                <th className="px-4 py-3 font-medium">Duration</th>
              </tr>
            </thead>
            <tbody>
              {sessions.length === 0 ? (
                <tr>
                  <td className="px-4 py-8 text-sm text-[var(--muted)]" colSpan={4}>
                    No sessions yet. Complete one practice run and it will appear here.
                  </td>
                </tr>
              ) : (
                sessions.map((session) => (
                  <tr key={session.id} className="border-t border-[var(--border)]">
                    <td className="px-4 py-4 text-sm">{formatTopic(session.topic)}</td>
                    <td className="px-4 py-4 text-sm">
                      {session.summary.totalCorrect} /{" "}
                      {session.summary.totalCorrect + session.summary.totalIncorrect}
                    </td>
                    <td className="px-4 py-4 text-sm">{session.summary.accuracy}%</td>
                    <td className="px-4 py-4 text-sm">{formatDuration(session.summary.durationMs)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="glass-card mt-8 rounded-[32px] p-6">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[var(--primary-strong)]">
          Content Catalog
        </p>
        <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {household.modules.map((module) => (
            <div key={module.id} className="rounded-[24px] bg-white/80 p-4">
              <p className="font-semibold">{module.moduleName}</p>
              <p className="mt-2 text-sm leading-6 text-[var(--muted)]">{module.adminNotes}</p>
              <p className="mt-3 text-xs font-semibold uppercase tracking-[0.16em] text-[var(--primary-strong)]">
                {module.releaseStage}
              </p>
            </div>
          ))}
        </div>
      </section>
    </DashboardShell>
  );
}
