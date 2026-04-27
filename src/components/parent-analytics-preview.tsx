"use client";

import Link from "next/link";
import { AnalyticsSnapshot, StoredPracticeSession } from "@/lib/data/contracts";
import {
  deriveParentAnalytics,
  formatTopicLabel,
} from "@/lib/analytics/parent-analytics";

type ParentAnalyticsPreviewProps = {
  analytics: AnalyticsSnapshot;
  childName: string;
  showCta?: boolean;
  sessions: StoredPracticeSession[];
};

function formatResponseLabel(responseMs: number) {
  return `${(responseMs / 1000).toFixed(1)}s`;
}

export function ParentAnalyticsPreview({
  analytics,
  childName,
  showCta = true,
  sessions,
}: ParentAnalyticsPreviewProps) {
  const model = deriveParentAnalytics(analytics, sessions);

  return (
    <section className="glass-card mt-8 rounded-[24px] p-6">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-sm font-medium uppercase tracking-[0.16em] text-[var(--muted)]">
            Parent Analytics
          </p>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight">
            {childName}&apos;s progress at a glance
          </h2>
          <p className="mt-3 max-w-2xl text-sm leading-7 text-[var(--muted)]">
            See score trends, topic confidence, and activity patterns without leaving the parent
            dashboard.
          </p>
        </div>
        {showCta ? (
          <Link
            href="/parent/analytics"
            className="inline-flex rounded-full bg-[var(--primary)] px-4 py-2 text-sm font-medium text-white"
          >
            Open full analytics
          </Link>
        ) : null}
      </div>

      {model.totalSessions === 0 ? (
        <div className="mt-6 rounded-[20px] border border-[var(--border)] bg-white p-6">
          <p className="text-lg font-semibold text-[var(--foreground)]">
            No analytics yet. Complete the first practice session to unlock score trends and topic
            insights.
          </p>
          <Link
            href="/practice"
            className="mt-5 inline-flex rounded-full bg-[var(--primary)] px-4 py-2 text-sm font-medium text-white"
          >
            Start practice
          </Link>
        </div>
      ) : (
        <>
          <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-[16px] border border-[var(--border)] bg-white p-5">
              <p className="text-sm text-[var(--muted)]">Questions solved</p>
              <p className="mt-2 text-3xl font-semibold">{model.totalQuestions}</p>
            </div>
            <div className="rounded-[16px] border border-[var(--border)] bg-white p-5">
              <p className="text-sm text-[var(--muted)]">Correct answers</p>
              <p className="mt-2 text-3xl font-semibold">{model.totalCorrect}</p>
            </div>
            <div className="rounded-[16px] border border-[var(--border)] bg-white p-5">
              <p className="text-sm text-[var(--muted)]">Average response</p>
              <p className="mt-2 text-3xl font-semibold">{formatResponseLabel(model.averageResponseMs)}</p>
            </div>
            <div className="rounded-[16px] border border-[var(--border)] bg-white p-5">
              <p className="text-sm text-[var(--muted)]">Active days this week</p>
              <p className="mt-2 text-3xl font-semibold">{model.activeDaysLast7} / 7</p>
            </div>
          </div>

          <div className="mt-6 grid gap-5 xl:grid-cols-[1.1fr_0.9fr]">
            <div className="rounded-[20px] border border-[var(--border)] bg-white p-5">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-medium uppercase tracking-[0.16em] text-[var(--muted)]">
                    Recent Performance
                  </p>
                  <p className="mt-2 text-sm text-[var(--muted)]">
                    Accuracy from the latest practice sessions.
                  </p>
                </div>
                <p className="rounded-full bg-[var(--secondary)] px-3 py-2 text-sm font-medium text-[var(--foreground)]">
                  Avg {model.averageAccuracy}%
                </p>
              </div>

              <div className="mt-6 flex items-end gap-3">
                {model.recentPerformance.map((point) => (
                  <div key={point.id} className="flex min-w-0 flex-1 flex-col items-center gap-3">
                    <div className="flex h-40 w-full items-end rounded-[16px] border border-[var(--border)] bg-white p-2">
                      <div
                        className="w-full rounded-[12px] bg-[var(--primary)]"
                        style={{ height: `${Math.max(18, point.accuracy)}%` }}
                      />
                    </div>
                    <div className="text-center">
                      <p className="text-xs font-semibold text-[var(--foreground)]">{point.label}</p>
                      <p className="mt-1 text-xs text-[var(--muted)]">{point.accuracy}%</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-[20px] border border-[var(--border)] bg-white p-5">
              <p className="text-sm font-medium uppercase tracking-[0.16em] text-[var(--muted)]">
                Topic Snapshot
              </p>
              <div className="mt-5 grid gap-4">
                {model.topicPerformance.slice(0, 3).map((topic) => (
                  <div key={topic.topic} className="rounded-[16px] border border-[var(--border)] bg-white p-4">
                    <div className="flex items-center justify-between gap-4">
                      <p className="font-semibold text-[var(--foreground)]">
                        {formatTopicLabel(topic.topic)}
                      </p>
                      <p className="text-sm font-medium text-[var(--primary)]">
                        {topic.averageAccuracy}%
                      </p>
                    </div>
                    <div className="mt-3 h-3 overflow-hidden rounded-full bg-[var(--secondary)]">
                      <div
                        className="h-full rounded-full bg-[var(--primary)]"
                        style={{ width: `${Math.max(12, topic.averageAccuracy)}%` }}
                      />
                    </div>
                    <p className="mt-3 text-sm text-[var(--muted)]">
                      {topic.totalSessions} sessions • {topic.totalCorrect}/{topic.totalQuestions} correct •{" "}
                      {formatResponseLabel(topic.averageResponseMs)} avg
                    </p>
                  </div>
                ))}
              </div>

              <div className="mt-5 rounded-[16px] border border-[var(--border)] bg-white p-4 text-sm text-[var(--muted)]">
                Focus next on{" "}
                <span className="font-semibold text-[var(--foreground)]">
                  {formatTopicLabel(model.focusTopic ?? analytics.bestTopic)}
                </span>{" "}
                while keeping the strongest momentum in{" "}
                <span className="font-semibold text-[var(--foreground)]">
                  {formatTopicLabel(model.strongestTopic ?? analytics.bestTopic)}
                </span>
                .
              </div>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
