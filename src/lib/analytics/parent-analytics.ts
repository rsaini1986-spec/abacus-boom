import { AnalyticsSnapshot, StoredPracticeSession } from "@/lib/data/contracts";
import { PracticeTopic } from "@/types/practice";

export type TopicPerformance = {
  topic: PracticeTopic;
  averageAccuracy: number;
  averageResponseMs: number;
  totalCorrect: number;
  totalQuestions: number;
  totalSessions: number;
};

export type ActivityDay = {
  isoDate: string;
  label: string;
  questions: number;
  sessions: number;
  totalMinutes: number;
};

export type RecentPerformancePoint = {
  accuracy: number;
  averageResponseMs: number;
  createdAt: string;
  id: string;
  label: string;
  scoreLabel: string;
  topic: PracticeTopic;
};

export type ParentAnalyticsModel = {
  activeDaysLast7: number;
  averageAccuracy: number;
  averageResponseMs: number;
  dailyActivity: ActivityDay[];
  focusTopic: PracticeTopic | null;
  latestSession: StoredPracticeSession | null;
  recentPerformance: RecentPerformancePoint[];
  strongestTopic: PracticeTopic | null;
  totalCorrect: number;
  totalIncorrect: number;
  totalMinutes: number;
  totalQuestions: number;
  totalSessions: number;
  topicPerformance: TopicPerformance[];
};

const weekdayFormatter = new Intl.DateTimeFormat("en-US", { weekday: "short" });

function toDayKey(value: Date | string) {
  const date = typeof value === "string" ? new Date(value) : new Date(value);
  date.setHours(0, 0, 0, 0);
  return date.toISOString().slice(0, 10);
}

function round(value: number) {
  return Math.round(value);
}

export function formatTopicLabel(topic: string) {
  return topic
    .split("_")
    .map((part) => `${part.slice(0, 1).toUpperCase()}${part.slice(1)}`)
    .join(" ");
}

export function formatAnalyticsDuration(durationMs: number) {
  const totalSeconds = Math.max(1, Math.round(durationMs / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

export function deriveParentAnalytics(
  analytics: AnalyticsSnapshot,
  sessions: StoredPracticeSession[],
): ParentAnalyticsModel {
  const orderedSessions = [...sessions].sort(
    (left, right) => new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime(),
  );
  const totalCorrect = orderedSessions.reduce((sum, session) => sum + session.summary.totalCorrect, 0);
  const totalIncorrect = orderedSessions.reduce(
    (sum, session) => sum + session.summary.totalIncorrect,
    0,
  );
  const totalQuestions = totalCorrect + totalIncorrect;
  const totalDurationMs = orderedSessions.reduce(
    (sum, session) => sum + session.summary.durationMs,
    0,
  );
  const totalResponseMs = orderedSessions.reduce(
    (sum, session) => sum + session.answers.reduce((inner, answer) => inner + answer.responseMs, 0),
    0,
  );
  const averageAccuracy =
    orderedSessions.length > 0
      ? round(
          orderedSessions.reduce((sum, session) => sum + session.summary.accuracy, 0) /
            orderedSessions.length,
        )
      : analytics.averageAccuracy;
  const averageResponseMs = totalQuestions > 0 ? round(totalResponseMs / totalQuestions) : 0;

  const topicMap = new Map<
    PracticeTopic,
    {
      responseMs: number;
      totalCorrect: number;
      totalQuestions: number;
      totalSessions: number;
    }
  >();

  for (const session of orderedSessions) {
    const current = topicMap.get(session.topic) ?? {
      responseMs: 0,
      totalCorrect: 0,
      totalQuestions: 0,
      totalSessions: 0,
    };
    const questionCount = session.summary.totalCorrect + session.summary.totalIncorrect;
    current.responseMs += session.answers.reduce((sum, answer) => sum + answer.responseMs, 0);
    current.totalCorrect += session.summary.totalCorrect;
    current.totalQuestions += questionCount;
    current.totalSessions += 1;
    topicMap.set(session.topic, current);
  }

  const topicPerformance = [...topicMap.entries()]
    .map(([topic, value]) => ({
      topic,
      averageAccuracy:
        value.totalQuestions > 0 ? round((value.totalCorrect / value.totalQuestions) * 100) : 0,
      averageResponseMs:
        value.totalQuestions > 0 ? round(value.responseMs / value.totalQuestions) : 0,
      totalCorrect: value.totalCorrect,
      totalQuestions: value.totalQuestions,
      totalSessions: value.totalSessions,
    }))
    .sort(
      (left, right) =>
        right.averageAccuracy - left.averageAccuracy || right.totalSessions - left.totalSessions,
    );

  const strongestTopic = topicPerformance[0]?.topic ?? analytics.bestTopic ?? null;
  const focusTopic =
    [...topicPerformance].sort(
      (left, right) =>
        left.averageAccuracy - right.averageAccuracy || right.totalSessions - left.totalSessions,
    )[0]?.topic ?? null;

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const activityMap = new Map<string, ActivityDay>();
  for (let offset = 6; offset >= 0; offset -= 1) {
    const day = new Date(today);
    day.setDate(today.getDate() - offset);
    const key = day.toISOString().slice(0, 10);
    activityMap.set(key, {
      isoDate: key,
      label: weekdayFormatter.format(day),
      questions: 0,
      sessions: 0,
      totalMinutes: 0,
    });
  }

  for (const session of orderedSessions) {
    const activityDay = activityMap.get(toDayKey(session.createdAt));
    if (!activityDay) {
      continue;
    }

    activityDay.sessions += 1;
    activityDay.questions += session.summary.totalCorrect + session.summary.totalIncorrect;
    activityDay.totalMinutes += round(session.summary.durationMs / 60000);
  }

  const dailyActivity = [...activityMap.values()];
  const activeDaysLast7 = dailyActivity.filter((day) => day.sessions > 0).length;
  const recentPerformance = orderedSessions
    .slice(0, 8)
    .reverse()
    .map((session, index) => ({
      accuracy: session.summary.accuracy,
      averageResponseMs: session.summary.averageResponseMs,
      createdAt: session.createdAt,
      id: session.id,
      label: `S${orderedSessions.slice(0, 8).length - index}`,
      scoreLabel: `${session.summary.totalCorrect}/${session.summary.totalCorrect + session.summary.totalIncorrect}`,
      topic: session.topic,
    }));

  return {
    activeDaysLast7,
    averageAccuracy,
    averageResponseMs,
    dailyActivity,
    focusTopic,
    latestSession: orderedSessions[0] ?? null,
    recentPerformance,
    strongestTopic,
    totalCorrect,
    totalIncorrect,
    totalMinutes: round(totalDurationMs / 60000),
    totalQuestions,
    totalSessions: orderedSessions.length,
    topicPerformance,
  };
}
