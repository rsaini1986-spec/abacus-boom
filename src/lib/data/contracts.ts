import { PracticeConfig, PracticeSessionSummary, PracticeTopic, VoiceStyle } from "@/types/practice";

export type ParentProfile = {
  id: string;
  fullName: string;
  email: string;
  country: string | null;
  preferredCurrency: string | null;
  createdAt: string;
};

export type ChildProfile = {
  id: string;
  displayName: string;
  age: number | null;
  photoDataUrl: string | null;
  defaultVoice: VoiceStyle;
  defaultVoiceSpeed: number;
  defaultPauseMs: number;
  defaultLevel: string;
};

export type SubjectRecord = {
  id: string;
  code: PracticeTopic;
  name: string;
  description: string;
  isActive: boolean;
  isPremium: boolean;
  sortOrder: number;
};

export type FeatureModuleRecord = {
  id: string;
  subjectId: string;
  moduleKey: string;
  moduleName: string;
  adminNotes: string | null;
  isActive: boolean;
  releaseStage: "beta" | "live" | "planned";
};

export type StoredPracticeAnswer = {
  questionIndex: number;
  prompt: number[];
  spokenSequence: string[];
  expectedAnswer: number;
  answerValue: string;
  isCorrect: boolean;
  responseMs: number;
};

export type NewPracticeSessionPayload = {
  config: PracticeConfig;
  summary: PracticeSessionSummary;
  answers: StoredPracticeAnswer[];
  startedAt: string;
  completedAt: string;
};

export type StoredPracticeSession = {
  id: string;
  childId: string;
  childName: string;
  topic: PracticeTopic;
  config: PracticeConfig;
  summary: PracticeSessionSummary;
  answers: StoredPracticeAnswer[];
  createdAt: string;
};

export type AnalyticsSnapshot = {
  totalSessions: number;
  averageAccuracy: number;
  bestTopic: PracticeTopic;
  latestSessions: StoredPracticeSession[];
};

export type HouseholdSnapshot = {
  parent: ParentProfile;
  child: ChildProfile | null;
  subjects: SubjectRecord[];
  modules: FeatureModuleRecord[];
};

export interface SessionRepository {
  list(): Promise<StoredPracticeSession[]>;
  save(session: StoredPracticeSession): Promise<void>;
  summarize(): Promise<AnalyticsSnapshot>;
}
