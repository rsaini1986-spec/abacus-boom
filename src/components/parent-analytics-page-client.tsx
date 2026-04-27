"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { DashboardShell } from "@/components/dashboard-shell";
import { ParentAnalyticsPreview } from "@/components/parent-analytics-preview";
import { ProfileAvatar } from "@/components/profile-avatar";
import { fetchAnalytics, fetchHousehold } from "@/lib/data/browser-api";
import { AnalyticsSnapshot, HouseholdSnapshot, StoredPracticeSession } from "@/lib/data/contracts";
import {
  deriveParentAnalytics,
  formatAnalyticsDuration,
  formatTopicLabel,
} from "@/lib/analytics/parent-analytics";

const emptyAnalytics: AnalyticsSnapshot = {
  totalSessions: 0,
  averageAccuracy: 0,
  bestTopic: "addition_subtraction",
  latestSessions: [],
};

function formatResponseLabel(responseMs: number) {
  return `${(responseMs / 1000).toFixed(1)}s`;
}

function formatSessionDate(value: string) {
  return new Intl.DateTimeFormat("en-US", {
    day: "numeric",
    month: "short",
  }).format(new Date(value));
}

export function ParentAnalyticsPageClient() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [household, setHousehold] = useState<HouseholdSnapshot | null>(null);
  const [analytics, setAnalytics] = useState<AnalyticsSnapshot>(emptyAnalytics);
  const [sessions, setSessions] = useState<StoredPracticeSession[]>([]);

  useEffect(() => {
    async function loadAnalytics() {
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
        setError(loadError instanceof Error ? loadError.message : "Unable to load analytics.");
      } finally {
        setLoading(false);
      }
    }

    void loadAnalytics();
  }, []);

  if (loading) {
    return (
      <DashboardShell
        title="Parent Analytics"
        subtitle="Preparing the parent insights view from the local SQLite session history."
      >
        <div className="glass-card rounded-[24px] p-6 text-sm text-[var(--muted)]">
          Loading the analytics report...
        </div>
      </DashboardShell>
    );
  }

  if (!household?.parent) {
    return (
      <DashboardShell
        title="Parent Analytics"
        subtitle="Sign in to see score trends, topic insights, and recent activity for the child profile."
      >
        <div className="glass-card rounded-[24px] p-6">
          <h2 className="text-2xl font-semibold tracking-tight">Parent sign-in needed</h2>
          <p className="mt-3 max-w-2xl text-sm leading-7 text-[var(--muted)]">
            The analytics report uses the saved local household session, so please sign in from the
            parent dashboard first.
          </p>
          <Link
            href="/parent"
            className="mt-6 inline-flex rounded-full bg-[var(--primary)] px-5 py-3 text-sm font-medium text-white"
          >
            Go to parent dashboard
          </Link>
        </div>
      </DashboardShell>
    );
  }

  const model = deriveParentAnalytics(analytics, sessions);
  const weeklyMaxQuestions = Math.max(...model.dailyActivity.map((entry) => entry.questions), 1);

  return (
    <DashboardShell
      title="Parent Analytics"
      subtitle="A dedicated view for score trends, topic strength, recent activity, and pace across the child’s practice history."
    >
      {error ? (
        <div className="glass-card mb-6 rounded-[16px] p-4 text-sm text-[var(--accent)]">{error}</div>
      ) : null}

      <div className="mb-6 flex flex-wrap gap-3">
        <Link
          href="/parent"
          className="rounded-full bg-[var(--secondary)] px-4 py-2 text-sm font-medium text-[var(--foreground)]"
        >
          Back to parent dashboard
        </Link>
        <Link
          href="/practice"
          className="rounded-full bg-[var(--primary)] px-4 py-2 text-sm font-medium text-white"
        >
          Open practice
        </Link>
      </div>

      <section className="grid gap-6 lg:grid-cols-[0.88fr_1.12fr]">
        <div className="glass-card rounded-[24px] p-6">
          <div className="flex items-center gap-4">
            <ProfileAvatar
              name={household.child?.displayName ?? "Child"}
              photoDataUrl={household.child?.photoDataUrl}
              sizeClassName="h-20 w-20"
              textClassName="text-2xl"
            />
            <div>
              <p className="text-sm font-medium uppercase tracking-[0.16em] text-[var(--muted)]">
                Analytics Profile
              </p>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight">
                {household.child?.displayName ?? "Child"}&apos;s learning pulse
              </h2>
              <p className="mt-2 text-sm text-[var(--muted)]">
                {household.parent.country ?? "Country not set"} • {model.totalSessions} sessions logged
              </p>
            </div>
          </div>

          <div className="mt-6 rounded-[20px] border border-[var(--border)] bg-white p-5">
            <p className="text-sm font-medium uppercase tracking-[0.16em] text-[var(--muted)]">
              Parent Summary
            </p>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div className="rounded-[16px] border border-[var(--border)] bg-white p-4">
                <p className="text-sm text-[var(--muted)]">Lifetime accuracy</p>
                <p className="mt-2 text-3xl font-semibold">{model.averageAccuracy}%</p>
              </div>
              <div className="rounded-[16px] border border-[var(--border)] bg-white p-4">
                <p className="text-sm text-[var(--muted)]">Practice time</p>
                <p className="mt-2 text-3xl font-semibold">{model.totalMinutes} min</p>
              </div>
              <div className="rounded-[16px] border border-[var(--border)] bg-white p-4">
                <p className="text-sm text-[var(--muted)]">Strongest topic</p>
                <p className="mt-2 text-2xl font-semibold">
                  {formatTopicLabel(model.strongestTopic ?? analytics.bestTopic)}
                </p>
              </div>
              <div className="rounded-[16px] border border-[var(--border)] bg-white p-4">
                <p className="text-sm text-[var(--muted)]">Focus next</p>
                <p className="mt-2 text-2xl font-semibold">
                  {formatTopicLabel(model.focusTopic ?? analytics.bestTopic)}
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="glass-card rounded-[24px] p-6">
          <p className="text-sm font-medium uppercase tracking-[0.16em] text-[var(--muted)]">
            Scoreboard
          </p>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-[16px] border border-[var(--border)] bg-white p-5">
              <p className="text-sm text-[var(--muted)]">Questions solved</p>
              <p className="mt-2 text-3xl font-semibold">{model.totalQuestions}</p>
            </div>
            <div className="rounded-[16px] border border-[var(--border)] bg-white p-5">
              <p className="text-sm text-[var(--muted)]">Correct answers</p>
              <p className="mt-2 text-3xl font-semibold">{model.totalCorrect}</p>
            </div>
            <div className="rounded-[16px] border border-[var(--border)] bg-white p-5">
              <p className="text-sm text-[var(--muted)]">Incorrect answers</p>
              <p className="mt-2 text-3xl font-semibold">{model.totalIncorrect}</p>
            </div>
            <div className="rounded-[16px] border border-[var(--border)] bg-white p-5">
              <p className="text-sm text-[var(--muted)]">Average response</p>
              <p className="mt-2 text-3xl font-semibold">{formatResponseLabel(model.averageResponseMs)}</p>
            </div>
          </div>

          <div className="mt-6 rounded-[16px] border border-[var(--border)] bg-white p-5 text-sm leading-7 text-[var(--muted)]">
            {model.latestSession
              ? `Latest session: ${formatTopicLabel(model.latestSession.topic)} at ${model.latestSession.summary.accuracy}% accuracy with ${formatAnalyticsDuration(model.latestSession.summary.durationMs)} of focused practice.`
              : "Once the child completes a session, this area will summarise the newest practice round."}
          </div>
        </div>
      </section>

      <ParentAnalyticsPreview
        analytics={analytics}
        childName={household.child?.displayName ?? "Child"}
        showCta={false}
        sessions={sessions}
      />

      <section className="glass-card mt-8 rounded-[24px] p-6">
        <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-sm font-medium uppercase tracking-[0.16em] text-[var(--muted)]">
              Weekly Activity
            </p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight">Last 7 days</h2>
          </div>
          <p className="text-sm text-[var(--muted)]">{model.activeDaysLast7} active days this week</p>
        </div>

        <div className="mt-6 grid gap-4 md:grid-cols-7">
          {model.dailyActivity.map((day) => (
            <div key={day.isoDate} className="rounded-[16px] border border-[var(--border)] bg-white p-4 text-center">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--muted)]">
                {day.label}
              </p>
              <div className="mt-4 flex h-32 items-end justify-center rounded-[14px] bg-[var(--secondary)] p-3">
                <div
                  className="w-full rounded-[10px] bg-[var(--primary)]"
                  style={{
                    height: `${Math.max(10, day.questions > 0 ? (day.questions / weeklyMaxQuestions) * 100 : 10)}%`,
                  }}
                />
              </div>
              <p className="mt-3 text-sm font-semibold text-[var(--foreground)]">{day.questions}</p>
              <p className="mt-1 text-xs text-[var(--muted)]">{day.sessions} sessions</p>
            </div>
          ))}
        </div>
      </section>

      <section className="glass-card mt-8 rounded-[24px] p-6">
        <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-sm font-medium uppercase tracking-[0.16em] text-[var(--muted)]">
              Topic Mastery
            </p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight">Subject-by-subject breakdown</h2>
          </div>
          <p className="text-sm text-[var(--muted)]">Accuracy, pace, and total solved questions</p>
        </div>
        <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {model.topicPerformance.length === 0 ? (
            <div className="rounded-[16px] border border-[var(--border)] bg-white p-5 text-sm text-[var(--muted)]">
              Topic analytics will appear after the first practice session.
            </div>
          ) : (
            model.topicPerformance.map((topic) => (
              <article key={topic.topic} className="rounded-[16px] border border-[var(--border)] bg-white p-5">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="font-semibold text-[var(--foreground)]">
                      {formatTopicLabel(topic.topic)}
                    </p>
                    <p className="mt-2 text-sm text-[var(--muted)]">
                      {topic.totalSessions} sessions • {topic.totalQuestions} questions
                    </p>
                  </div>
                  <p className="text-xl font-semibold text-[var(--primary)]">
                    {topic.averageAccuracy}%
                  </p>
                </div>
                <div className="mt-4 h-3 overflow-hidden rounded-full bg-[var(--secondary)]">
                  <div
                    className="h-full rounded-full bg-[var(--primary)]"
                    style={{ width: `${Math.max(12, topic.averageAccuracy)}%` }}
                  />
                </div>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <div className="rounded-[14px] border border-[var(--border)] bg-white p-3">
                    <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--muted)]">
                      Correct
                    </p>
                    <p className="mt-2 text-lg font-semibold text-[var(--foreground)]">
                      {topic.totalCorrect}/{topic.totalQuestions}
                    </p>
                  </div>
                  <div className="rounded-[14px] border border-[var(--border)] bg-white p-3">
                    <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--muted)]">
                      Avg response
                    </p>
                    <p className="mt-2 text-lg font-semibold text-[var(--foreground)]">
                      {formatResponseLabel(topic.averageResponseMs)}
                    </p>
                  </div>
                </div>
              </article>
            ))
          )}
        </div>
      </section>

      <section className="glass-card mt-8 rounded-[24px] p-6">
        <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-sm font-medium uppercase tracking-[0.16em] text-[var(--muted)]">
              Session Ledger
            </p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight">Detailed history</h2>
          </div>
          <p className="text-sm text-[var(--muted)]">Every saved practice round for parents to review</p>
        </div>
        <div className="mt-6 overflow-hidden rounded-[24px] border border-[var(--border)]">
          <table className="w-full border-collapse bg-white/80 text-left">
            <thead>
              <tr className="text-sm text-[var(--muted)]">
                <th className="px-4 py-3 font-medium">Date</th>
                <th className="px-4 py-3 font-medium">Topic</th>
                <th className="px-4 py-3 font-medium">Score</th>
                <th className="px-4 py-3 font-medium">Accuracy</th>
                <th className="px-4 py-3 font-medium">Avg response</th>
                <th className="px-4 py-3 font-medium">Duration</th>
              </tr>
            </thead>
            <tbody>
              {sessions.length === 0 ? (
                <tr>
                  <td className="px-4 py-8 text-sm text-[var(--muted)]" colSpan={6}>
                    No sessions yet. Complete one practice run and it will appear here.
                  </td>
                </tr>
              ) : (
                sessions.map((session) => (
                  <tr key={session.id} className="border-t border-[var(--border)]">
                    <td className="px-4 py-4 text-sm">{formatSessionDate(session.createdAt)}</td>
                    <td className="px-4 py-4 text-sm">{formatTopicLabel(session.topic)}</td>
                    <td className="px-4 py-4 text-sm">
                      {session.summary.totalCorrect}/
                      {session.summary.totalCorrect + session.summary.totalIncorrect}
                    </td>
                    <td className="px-4 py-4 text-sm">{session.summary.accuracy}%</td>
                    <td className="px-4 py-4 text-sm">
                      {formatResponseLabel(session.summary.averageResponseMs)}
                    </td>
                    <td className="px-4 py-4 text-sm">
                      {formatAnalyticsDuration(session.summary.durationMs)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </DashboardShell>
  );
}
