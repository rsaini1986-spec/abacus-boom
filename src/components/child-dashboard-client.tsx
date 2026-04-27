"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { DashboardShell } from "@/components/dashboard-shell";
import { MetricCard } from "@/components/metric-card";
import { ProfileAvatar } from "@/components/profile-avatar";
import { TopicCard } from "@/components/topic-card";
import { fetchAnalytics, fetchHousehold } from "@/lib/data/browser-api";
import { HouseholdSnapshot } from "@/lib/data/contracts";
import { formatCurrencyLabel } from "@/lib/profile/localization";
import { getVoiceStyleLabel } from "@/lib/voice/voice-style";

function formatTopic(topic: string) {
  return topic
    .split("_")
    .map((part) => `${part.slice(0, 1).toUpperCase()}${part.slice(1)}`)
    .join(" ");
}

export function ChildDashboardClient() {
  const [loading, setLoading] = useState(true);
  const [household, setHousehold] = useState<HouseholdSnapshot | null>(null);
  const [sessionCount, setSessionCount] = useState(0);
  const [averageAccuracy, setAverageAccuracy] = useState(0);
  const [bestTopic, setBestTopic] = useState("Addition Subtraction");

  useEffect(() => {
    let cancelled = false;

    async function loadData() {
      setLoading(true);
      try {
        const householdResponse = await fetchHousehold();
        if (!householdResponse.authenticated || !householdResponse.household) {
          if (!cancelled) {
            setHousehold(null);
            setSessionCount(0);
            setAverageAccuracy(0);
          }
          return;
        }

        const analyticsResponse = await fetchAnalytics();
        if (!cancelled) {
          setHousehold(householdResponse.household);
          setSessionCount(analyticsResponse.analytics.totalSessions);
          setAverageAccuracy(analyticsResponse.analytics.averageAccuracy);
          setBestTopic(formatTopic(analyticsResponse.analytics.bestTopic));
        }
      } catch {
        if (!cancelled) {
          setHousehold(null);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadData();

    return () => {
      cancelled = true;
    };
  }, []);

  if (loading) {
    return (
      <DashboardShell
        title="Loading child dashboard"
        subtitle="Pulling the saved household profile and practice history from the local database."
      >
        <div className="glass-card rounded-[32px] p-6 text-sm text-[var(--muted)]">
          Preparing the child dashboard...
        </div>
      </DashboardShell>
    );
  }

  if (!household?.child) {
    return (
      <DashboardShell
        title="Child Dashboard"
        subtitle="The child area becomes personalized after a parent creates the household and first child profile."
      >
        <div className="glass-card rounded-[32px] p-6">
          <h2 className="text-2xl font-semibold tracking-tight">Set up a parent account first</h2>
          <p className="mt-3 max-w-2xl text-sm leading-7 text-[var(--muted)]">
            Once the parent creates the first household profile, this page will show the child name,
            practice history, and recommended topics pulled from the local SQLite database.
          </p>
          <Link
            href="/parent"
            className="mt-6 inline-flex rounded-full bg-[var(--primary)] px-5 py-3 text-sm font-semibold text-white"
          >
            Create parent account
          </Link>
        </div>
      </DashboardShell>
    );
  }

  return (
    <DashboardShell
      title={`Hi ${household.child.displayName}, ready to practice?`}
      subtitle="This dashboard now reflects the saved parent and child profile instead of demo-only placeholder data."
    >
      <section className="glass-card rounded-[32px] p-6">
        <div className="flex flex-wrap items-center gap-4">
          <ProfileAvatar
            name={household.child.displayName}
            photoDataUrl={household.child.photoDataUrl}
            sizeClassName="h-20 w-20"
            textClassName="text-2xl"
          />
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[var(--primary-strong)]">
              Child Profile
            </p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight">{household.child.displayName}</h2>
            <p className="mt-2 text-sm leading-6 text-[var(--muted)]">
              {household.child.age ? `Age ${household.child.age}` : "Age not set"} • {household.parent.country ?? "Country not set"} • {formatCurrencyLabel(household.parent.preferredCurrency, household.parent.country)}
            </p>
          </div>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        <MetricCard label="Saved sessions" value={`${sessionCount}`} />
        <MetricCard label="Average accuracy" value={`${averageAccuracy}%`} />
        <MetricCard label="Best topic" value={bestTopic} />
      </section>

      <section className="mt-8">
        <div className="mb-5 flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight">Pick a topic</h2>
            <p className="mt-2 text-sm text-[var(--muted)]">
              These topics are loaded from the admin-ready subject catalog stored in the local
              database.
            </p>
          </div>
        </div>
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {household.subjects.map((topic) => (
            <TopicCard
              key={topic.id}
              name={topic.name}
              description={topic.description}
              badge={topic.isPremium ? "Premium" : "Free"}
            />
          ))}
        </div>
      </section>

      <section className="mt-8 grid gap-5 lg:grid-cols-[0.9fr_1.1fr]">
        <div className="glass-card rounded-[32px] p-6">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[var(--primary-strong)]">
            Next Session
          </p>
          <h2 className="mt-4 text-2xl font-semibold tracking-tight">
            {bestTopic === "Addition Subtraction"
              ? "Start with addition practice using spoken numbers"
              : `Keep building on ${bestTopic}`}
          </h2>
          <div className="mt-6 space-y-3 text-sm text-[var(--muted)]">
            <div className="rounded-2xl bg-white/80 px-4 py-3">
              Child sound style: {getVoiceStyleLabel(household.child.defaultVoice)}
            </div>
            <div className="rounded-2xl bg-white/80 px-4 py-3">
              Voice speed: {household.child.defaultVoiceSpeed}x
            </div>
            <div className="rounded-2xl bg-white/80 px-4 py-3">
              Default pause: {household.child.defaultPauseMs} ms
            </div>
          </div>
          <Link
            href="/practice"
            className="mt-6 inline-flex rounded-full bg-[var(--primary)] px-5 py-3 text-sm font-semibold text-white"
          >
            Start Practice
          </Link>
        </div>

        <div className="glass-card rounded-[32px] p-6">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[var(--primary-strong)]">
            Family Setup
          </p>
          <div className="mt-5 grid gap-4 md:grid-cols-4">
            <div className="rounded-[24px] bg-white/80 p-4">
              <p className="font-semibold">Parent</p>
              <p className="mt-2 text-sm leading-6 text-[var(--muted)]">
                {household.parent.fullName}
                <br />
                {household.parent.country ?? "Country not set"}
              </p>
            </div>
            <div className="rounded-[24px] bg-white/80 p-4">
              <p className="font-semibold">Child</p>
              <div className="mt-3 flex items-center gap-3">
                <ProfileAvatar
                  name={household.child.displayName}
                  photoDataUrl={household.child.photoDataUrl}
                  sizeClassName="h-12 w-12"
                  textClassName="text-base"
                />
                <p className="text-sm leading-6 text-[var(--muted)]">{household.child.displayName}</p>
              </div>
            </div>
            <div className="rounded-[24px] bg-white/80 p-4">
              <p className="font-semibold">Currency</p>
              <p className="mt-2 text-sm leading-6 text-[var(--muted)]">
                {formatCurrencyLabel(household.parent.preferredCurrency, household.parent.country)}
              </p>
            </div>
            <div className="rounded-[24px] bg-white/80 p-4">
              <p className="font-semibold">Plan</p>
              <p className="mt-2 text-sm leading-6 text-[var(--muted)]">Free Starter</p>
            </div>
          </div>
        </div>
      </section>
    </DashboardShell>
  );
}
