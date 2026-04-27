import "server-only";

import { randomUUID } from "node:crypto";
import {
  AnalyticsSnapshot,
  ChildProfile,
  FeatureModuleRecord,
  HouseholdSnapshot,
  NewPracticeSessionPayload,
  ParentProfile,
  StoredPracticeAnswer,
  StoredPracticeSession,
  SubjectRecord,
} from "@/lib/data/contracts";
import { getCurrencyForCountry } from "@/lib/profile/localization";
import { createAdminClient } from "@/lib/supabase/admin";
import { normalizeVoiceStyle } from "@/lib/voice/voice-style";
import { PracticeTopic } from "@/types/practice";

type RegisterParentInput = {
  fullName: string;
  email: string;
  password: string;
  country: string;
  childName: string;
  childAge: number | null;
  childPhotoDataUrl: string | null;
};

const seedPlans = [
  {
    id: "45d0f073-b96f-46d8-a689-89e511f25085",
    code: "free_starter",
    name: "Free Starter",
    billingInterval: "free",
    priceAmount: 0,
    currency: "USD",
    isActive: true,
  },
  {
    id: "67d503db-a70f-4c62-b531-327c4c521517",
    code: "premium_family",
    name: "Premium Family",
    billingInterval: "monthly",
    priceAmount: 12,
    currency: "USD",
    isActive: true,
  },
] as const;

const seedSubjects = [
  {
    id: "a2be4eff-d58d-4dd7-9678-4c87f5baab31",
    code: "addition_subtraction",
    name: "Addition & Subtraction",
    description: "Core abacus drills for daily mental math practice.",
    isActive: true,
    isPremium: false,
    sortOrder: 1,
  },
  {
    id: "f43149f1-b410-4715-a16d-dae61ce2f836",
    code: "multiplication",
    name: "Multiplication",
    description: "Progressive multiplication challenges with spoken prompts.",
    isActive: true,
    isPremium: false,
    sortOrder: 2,
  },
  {
    id: "b0721f67-7d0b-4363-a516-cdf51a1d9bc7",
    code: "division",
    name: "Division",
    description: "Division sessions with clean pacing for abacus learners.",
    isActive: true,
    isPremium: false,
    sortOrder: 3,
  },
  {
    id: "ff3774d0-37f4-40e0-a9e2-0707650f569a",
    code: "square_roots",
    name: "Square Roots",
    description: "Advanced root recognition and answer speed practice.",
    isActive: true,
    isPremium: true,
    sortOrder: 4,
  },
  {
    id: "4e443a2f-4518-43db-8d66-8f4f59d3071f",
    code: "cube_roots",
    name: "Cube Roots",
    description: "Advanced cube root drills for high-level students.",
    isActive: true,
    isPremium: true,
    sortOrder: 5,
  },
] as const;

const subjectIdByCode = new Map<PracticeTopic, string>(
  seedSubjects.map((subject) => [subject.code, subject.id]),
);
const subjectCodeById = new Map<string, PracticeTopic>(
  seedSubjects.map((subject) => [subject.id, subject.code]),
);

const seedModules = [
  {
    id: "6cf9e67d-f3a9-460a-b25c-e8ab43bc18bd",
    subjectId: subjectIdByCode.get("addition_subtraction")!,
    moduleKey: "guided_voice_v1",
    moduleName: "Guided Voice Practice",
    adminNotes: "Launch-ready voice flow for daily drills.",
    isActive: true,
    releaseStage: "live",
  },
  {
    id: "c6db7df1-28d4-457c-b9e4-84a6febd96c8",
    subjectId: subjectIdByCode.get("multiplication")!,
    moduleKey: "speed_builder_v1",
    moduleName: "Speed Builder",
    adminNotes: "Good premium upsell candidate after core fluency.",
    isActive: true,
    releaseStage: "beta",
  },
  {
    id: "188e59ad-f9ef-491a-9d4f-7099af834841",
    subjectId: subjectIdByCode.get("square_roots")!,
    moduleKey: "root_mastery_v1",
    moduleName: "Root Mastery",
    adminNotes: "Planned advanced module for premium subscribers.",
    isActive: true,
    releaseStage: "planned",
  },
] as const;

let seedPromise: Promise<void> | null = null;

function mapParent(row: {
  country: string | null;
  created_at: string;
  email: string;
  full_name: string;
  id: string;
  preferred_currency: string | null;
}): ParentProfile {
  return {
    id: row.id,
    fullName: row.full_name,
    email: row.email,
    country: row.country,
    preferredCurrency: row.preferred_currency,
    createdAt: row.created_at,
  };
}

function mapChild(row: {
  age: number | null;
  default_level: string;
  default_pause_ms: number;
  default_voice: string;
  default_voice_speed: number;
  display_name: string;
  id: string;
  photo_data_url: string | null;
}): ChildProfile {
  return {
    id: row.id,
    displayName: row.display_name,
    age: row.age,
    photoDataUrl: row.photo_data_url,
    defaultVoice: normalizeVoiceStyle(row.default_voice),
    defaultVoiceSpeed: Number(row.default_voice_speed),
    defaultPauseMs: row.default_pause_ms,
    defaultLevel: row.default_level,
  };
}

function mapSubject(row: {
  code: PracticeTopic;
  description: string | null;
  id: string;
  is_active: boolean;
  is_premium: boolean;
  name: string;
  sort_order: number;
}): SubjectRecord {
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    description: row.description ?? "",
    isActive: Boolean(row.is_active),
    isPremium: Boolean(row.is_premium),
    sortOrder: row.sort_order,
  };
}

function mapModule(row: {
  admin_notes: string | null;
  id: string;
  is_active: boolean;
  module_key: string;
  module_name: string;
  release_stage: "beta" | "live" | "planned";
  subject_id: string;
}): FeatureModuleRecord {
  return {
    id: row.id,
    subjectId: row.subject_id,
    moduleKey: row.module_key,
    moduleName: row.module_name,
    adminNotes: row.admin_notes,
    isActive: Boolean(row.is_active),
    releaseStage: row.release_stage,
  };
}

async function ensureSupabaseCoreData() {
  if (!seedPromise) {
    seedPromise = seedSupabaseCoreData().catch((error) => {
      seedPromise = null;
      throw error;
    });
  }

  await seedPromise;
}

async function seedSupabaseCoreData() {
  const admin = createAdminClient();
  const now = new Date().toISOString();

  const { error: planError } = await admin.from("subscription_plans").upsert(
    seedPlans.map((plan) => ({
      id: plan.id,
      code: plan.code,
      name: plan.name,
      billing_interval: plan.billingInterval,
      price_amount: plan.priceAmount,
      currency: plan.currency,
      is_active: plan.isActive,
      created_at: now,
    })),
    { onConflict: "code" },
  );

  if (planError) {
    throw new Error(planError.message);
  }

  const { error: subjectError } = await admin.from("subjects").upsert(
    seedSubjects.map((subject) => ({
      id: subject.id,
      code: subject.code,
      name: subject.name,
      description: subject.description,
      is_active: subject.isActive,
      is_premium: subject.isPremium,
      sort_order: subject.sortOrder,
      created_at: now,
      updated_at: now,
    })),
    { onConflict: "code" },
  );

  if (subjectError) {
    throw new Error(subjectError.message);
  }

  const { error: moduleError } = await admin.from("feature_modules").upsert(
    seedModules.map((module) => ({
      id: module.id,
      subject_id: module.subjectId,
      module_key: module.moduleKey,
      module_name: module.moduleName,
      admin_notes: module.adminNotes,
      is_active: module.isActive,
      release_stage: module.releaseStage,
      created_at: now,
      updated_at: now,
    })),
    { onConflict: "module_key" },
  );

  if (moduleError) {
    throw new Error(moduleError.message);
  }
}

async function getPrimaryChildForParent(userId: string) {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("child_profiles")
    .select(
      "id, display_name, age, photo_data_url, default_voice, default_voice_speed, default_pause_ms, default_level",
    )
    .eq("parent_user_id", userId)
    .order("created_at", { ascending: true })
    .limit(1);

  if (error) {
    throw new Error(error.message);
  }

  return data?.[0] ? mapChild(data[0]) : null;
}

async function listAnswersForSession(sessionId: string) {
  const admin = createAdminClient();
  const { data: questions, error: questionError } = await admin
    .from("session_questions")
    .select("id, question_index, prompt_json, expected_answer, spoken_sequence_json")
    .eq("session_id", sessionId)
    .order("question_index", { ascending: true });

  if (questionError) {
    throw new Error(questionError.message);
  }

  if (!questions || questions.length === 0) {
    return [] satisfies StoredPracticeAnswer[];
  }

  const questionIds = questions.map((question) => question.id);
  const { data: answers, error: answerError } = await admin
    .from("session_answers")
    .select("session_question_id, answer_value, is_correct, response_ms")
    .in("session_question_id", questionIds);

  if (answerError) {
    throw new Error(answerError.message);
  }

  const answerByQuestionId = new Map(
    (answers ?? []).map((answer) => [answer.session_question_id, answer]),
  );

  return questions.map(
    (question): StoredPracticeAnswer => ({
      questionIndex: question.question_index,
      prompt: JSON.parse(question.prompt_json) as number[],
      spokenSequence: JSON.parse(question.spoken_sequence_json) as string[],
      expectedAnswer: Number(question.expected_answer),
      answerValue: answerByQuestionId.get(question.id)?.answer_value ?? "",
      isCorrect: Boolean(answerByQuestionId.get(question.id)?.is_correct),
      responseMs: answerByQuestionId.get(question.id)?.response_ms ?? 0,
    }),
  );
}

export async function listSupabaseSubjects() {
  await ensureSupabaseCoreData();

  const admin = createAdminClient();
  const { data, error } = await admin
    .from("subjects")
    .select("id, code, name, description, is_active, is_premium, sort_order")
    .eq("is_active", true)
    .order("sort_order", { ascending: true });

  if (error) {
    throw new Error(error.message);
  }

  return (data ?? []).map(mapSubject);
}

export async function listSupabaseFeatureModules() {
  await ensureSupabaseCoreData();

  const admin = createAdminClient();
  const { data, error } = await admin
    .from("feature_modules")
    .select(
      "id, subject_id, module_key, module_name, admin_notes, is_active, release_stage",
    )
    .order("module_name", { ascending: true });

  if (error) {
    throw new Error(error.message);
  }

  return (data ?? []).map(mapModule);
}

export async function getSupabaseHouseholdForUserId(userId: string) {
  await ensureSupabaseCoreData();

  const admin = createAdminClient();
  const { data: user, error } = await admin
    .from("users")
    .select("id, full_name, email, country, preferred_currency, created_at")
    .eq("id", userId)
    .maybeSingle();

  if (error) {
    throw new Error(error.message);
  }

  if (!user) {
    return null;
  }

  const [child, subjects, modules] = await Promise.all([
    getPrimaryChildForParent(userId),
    listSupabaseSubjects(),
    listSupabaseFeatureModules(),
  ]);

  return {
    parent: mapParent(user),
    child,
    subjects,
    modules,
  } satisfies HouseholdSnapshot;
}

export async function writeSupabaseAuditLog(
  actorUserId: string | null,
  actorRole: string,
  action: string,
  entityType: string,
  entityId: string | null,
  metadata: Record<string, unknown>,
) {
  const admin = createAdminClient();
  const { error } = await admin.from("audit_logs").insert({
    id: randomUUID(),
    actor_user_id: actorUserId,
    actor_role: actorRole,
    action,
    entity_type: entityType,
    entity_id: entityId,
    metadata_json: JSON.stringify(metadata),
    created_at: new Date().toISOString(),
  });

  if (error) {
    throw new Error(error.message);
  }
}

export async function createSupabaseParentProfile(
  userId: string,
  input: RegisterParentInput,
) {
  await ensureSupabaseCoreData();

  const admin = createAdminClient();
  const now = new Date().toISOString();
  const preferredCurrency = getCurrencyForCountry(input.country).currencyCode;

  const { error: userError } = await admin.from("users").insert({
    id: userId,
    role: "parent",
    full_name: input.fullName.trim(),
    email: input.email.trim().toLowerCase(),
    country: input.country,
    preferred_currency: preferredCurrency,
    password_hash: null,
    created_at: now,
    updated_at: now,
  });

  if (userError) {
    throw new Error(userError.message);
  }

  const childId = randomUUID();
  const { error: childError } = await admin.from("child_profiles").insert({
    id: childId,
    parent_user_id: userId,
    display_name: input.childName.trim(),
    age: input.childAge,
    avatar_key: "kite",
    photo_data_url: input.childPhotoDataUrl,
    default_voice: "india",
    default_voice_speed: 1,
    default_pause_ms: 900,
    default_level: "beginner",
    created_at: now,
    updated_at: now,
  });

  if (childError) {
    throw new Error(childError.message);
  }

  const { error: subscriptionError } = await admin.from("user_subscriptions").insert({
    id: randomUUID(),
    user_id: userId,
    plan_id: seedPlans[0].id,
    status: "active",
    start_date: now,
    end_date: null,
    provider: "supabase",
    provider_subscription_id: null,
    created_at: now,
    updated_at: now,
  });

  if (subscriptionError) {
    throw new Error(subscriptionError.message);
  }

  await writeSupabaseAuditLog(userId, "parent", "register", "user", userId, {
    childId,
    country: input.country,
    preferredCurrency,
    hasChildPhoto: Boolean(input.childPhotoDataUrl),
  });
}

export async function listSupabaseSessionsForUserId(userId: string) {
  const admin = createAdminClient();
  const { data: childRows, error: childError } = await admin
    .from("child_profiles")
    .select("id, display_name")
    .eq("parent_user_id", userId)
    .order("created_at", { ascending: true });

  if (childError) {
    throw new Error(childError.message);
  }

  if (!childRows || childRows.length === 0) {
    return [] satisfies StoredPracticeSession[];
  }

  const childNameById = new Map(childRows.map((child) => [child.id, child.display_name]));
  const childIds = childRows.map((child) => child.id);

  const { data: sessions, error: sessionError } = await admin
    .from("practice_sessions")
    .select(
      "id, child_profile_id, subject_id, difficulty_level, total_questions, number_count_per_question, digits_per_number, voice_type, voice_speed, pause_ms, timer_enabled, total_correct, total_incorrect, accuracy, average_response_ms, duration_ms, created_at",
    )
    .in("child_profile_id", childIds)
    .order("created_at", { ascending: false });

  if (sessionError) {
    throw new Error(sessionError.message);
  }

  const storedSessions = await Promise.all(
    (sessions ?? []).map(async (session): Promise<StoredPracticeSession> => ({
      id: session.id,
      childId: session.child_profile_id,
      childName: childNameById.get(session.child_profile_id) ?? "Child",
      topic: subjectCodeById.get(session.subject_id) ?? "addition_subtraction",
      config: {
        topic: subjectCodeById.get(session.subject_id) ?? "addition_subtraction",
        difficulty: session.difficulty_level,
        totalQuestions: session.total_questions,
        numbersPerQuestion: session.number_count_per_question,
        digitsPerNumber: session.digits_per_number,
        voiceStyle: normalizeVoiceStyle(session.voice_type),
        voiceSpeed: Number(session.voice_speed),
        pauseMs: session.pause_ms,
        timerEnabled: Boolean(session.timer_enabled),
      },
      summary: {
        totalCorrect: session.total_correct,
        totalIncorrect: session.total_incorrect,
        accuracy: Number(session.accuracy),
        averageResponseMs: session.average_response_ms ?? 0,
        durationMs: session.duration_ms ?? 0,
      },
      answers: await listAnswersForSession(session.id),
      createdAt: session.created_at,
    })),
  );

  return storedSessions;
}

export async function summarizeSupabaseAnalyticsForUserId(userId: string) {
  const sessions = await listSupabaseSessionsForUserId(userId);

  if (sessions.length === 0) {
    return {
      totalSessions: 0,
      averageAccuracy: 0,
      bestTopic: "addition_subtraction",
      latestSessions: [],
    } satisfies AnalyticsSnapshot;
  }

  const averageAccuracy =
    sessions.reduce((sum, session) => sum + session.summary.accuracy, 0) / sessions.length;

  const topicScores = new Map<PracticeTopic, number>();
  for (const session of sessions) {
    topicScores.set(session.topic, (topicScores.get(session.topic) ?? 0) + session.summary.accuracy);
  }

  let bestTopic = sessions[0].topic;
  let bestScore = -1;
  for (const [topic, score] of topicScores.entries()) {
    if (score > bestScore) {
      bestTopic = topic;
      bestScore = score;
    }
  }

  return {
    totalSessions: sessions.length,
    averageAccuracy: Number(averageAccuracy.toFixed(1)),
    bestTopic,
    latestSessions: sessions.slice(0, 5),
  } satisfies AnalyticsSnapshot;
}

export async function saveSupabasePracticeSessionForUserId(
  userId: string,
  payload: NewPracticeSessionPayload,
) {
  await ensureSupabaseCoreData();

  const child = await getPrimaryChildForParent(userId);
  if (!child) {
    throw new Error("Create a child profile before starting practice.");
  }

  const subjectId = subjectIdByCode.get(payload.config.topic);
  if (!subjectId) {
    throw new Error("Selected subject is not available.");
  }

  const admin = createAdminClient();
  const sessionId = randomUUID();
  const createdAt = payload.completedAt || new Date().toISOString();
  const score = payload.summary.totalCorrect;

  const { error: sessionError } = await admin.from("practice_sessions").insert({
    id: sessionId,
    child_profile_id: child.id,
    subject_id: subjectId,
    session_mode: "practice",
    difficulty_level: payload.config.difficulty,
    number_count_per_question: payload.config.numbersPerQuestion,
    digits_per_number: payload.config.digitsPerNumber,
    total_questions: payload.config.totalQuestions,
    voice_type: normalizeVoiceStyle(payload.config.voiceStyle),
    voice_speed: payload.config.voiceSpeed,
    pause_ms: payload.config.pauseMs,
    timer_enabled: payload.config.timerEnabled,
    started_at: payload.startedAt,
    completed_at: payload.completedAt,
    total_correct: payload.summary.totalCorrect,
    total_incorrect: payload.summary.totalIncorrect,
    score,
    accuracy: payload.summary.accuracy,
    average_response_ms: payload.summary.averageResponseMs,
    duration_ms: payload.summary.durationMs,
    created_at: createdAt,
  });

  if (sessionError) {
    throw new Error(sessionError.message);
  }

  const questionRows = payload.answers.map((answer) => {
    const questionId = randomUUID();

    return {
      questionId,
      question: {
        id: questionId,
        session_id: sessionId,
        question_index: answer.questionIndex,
        prompt_json: JSON.stringify(answer.prompt),
        expected_answer: answer.expectedAnswer,
        spoken_sequence_json: JSON.stringify(answer.spokenSequence),
        created_at: createdAt,
      },
      answer: {
        id: randomUUID(),
        session_question_id: questionId,
        answer_value: answer.answerValue,
        is_correct: answer.isCorrect,
        response_ms: answer.responseMs,
        answered_at: createdAt,
      },
    };
  });

  if (questionRows.length > 0) {
    const { error: questionError } = await admin
      .from("session_questions")
      .insert(questionRows.map((entry) => entry.question));

    if (questionError) {
      throw new Error(questionError.message);
    }

    const { error: answerError } = await admin
      .from("session_answers")
      .insert(questionRows.map((entry) => entry.answer));

    if (answerError) {
      throw new Error(answerError.message);
    }
  }

  await writeSupabaseAuditLog(userId, "parent", "save_practice_session", "practice_session", sessionId, {
    childId: child.id,
    totalQuestions: payload.config.totalQuestions,
    topic: payload.config.topic,
  });

  return sessionId;
}
