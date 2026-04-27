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
import {
  createSessionExpiryDate,
  createSessionToken,
  hashPassword,
  hashSessionToken,
  normalizeEmail,
  verifyPassword,
} from "@/lib/server/auth";
import { getCurrencyForCountry } from "@/lib/profile/localization";
import { getDatabase } from "@/lib/server/database";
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

type LoginParentInput = {
  email: string;
  password: string;
};

type AuthResult = {
  household: HouseholdSnapshot;
  sessionToken: string;
  sessionExpiresAt: Date;
};

function toBoolean(value: number | boolean) {
  return Boolean(value);
}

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
  description: string;
  id: string;
  is_active: number | boolean;
  is_premium: number | boolean;
  name: string;
  sort_order: number;
}): SubjectRecord {
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    description: row.description,
    isActive: toBoolean(row.is_active),
    isPremium: toBoolean(row.is_premium),
    sortOrder: row.sort_order,
  };
}

function mapModule(row: {
  admin_notes: string | null;
  id: string;
  is_active: number | boolean;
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
    isActive: toBoolean(row.is_active),
    releaseStage: row.release_stage,
  };
}

function createSessionForUser(userId: string) {
  const db = getDatabase();
  const sessionToken = createSessionToken();
  const tokenHash = hashSessionToken(sessionToken);
  const now = new Date().toISOString();
  const expiresAt = createSessionExpiryDate();

  db.prepare(
    `
      INSERT INTO auth_sessions
      (id, user_id, session_token_hash, expires_at, created_at, last_seen_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `,
  ).run(randomUUID(), userId, tokenHash, expiresAt.toISOString(), now, now);

  return {
    sessionToken,
    sessionExpiresAt: expiresAt,
  };
}

function writeAuditLog(actorUserId: string | null, actorRole: string, action: string, entityType: string, entityId: string, metadata: Record<string, unknown>) {
  const db = getDatabase();
  db.prepare(
    `
      INSERT INTO audit_logs
      (id, actor_user_id, actor_role, action, entity_type, entity_id, metadata_json, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `,
  ).run(
    randomUUID(),
    actorUserId,
    actorRole,
    action,
    entityType,
    entityId,
    JSON.stringify(metadata),
    new Date().toISOString(),
  );
}

function getPrimaryChildForParent(parentId: string) {
  const db = getDatabase();
  const child = db
    .prepare(
      `
        SELECT id, display_name, age, photo_data_url, default_voice, default_voice_speed, default_pause_ms, default_level
        FROM child_profiles
        WHERE parent_user_id = ?
        ORDER BY created_at ASC
        LIMIT 1
      `,
    )
    .get(parentId) as
    | {
        age: number | null;
        default_level: string;
        default_pause_ms: number;
        default_voice: string;
        default_voice_speed: number;
        display_name: string;
        id: string;
        photo_data_url: string | null;
      }
    | undefined;

  return child ? mapChild(child) : null;
}

export function listSubjects() {
  const db = getDatabase();
  const rows = db
    .prepare(
      `
        SELECT id, code, name, description, is_active, is_premium, sort_order
        FROM subjects
        WHERE is_active = 1
        ORDER BY sort_order ASC
      `,
    )
    .all() as Array<{
    code: PracticeTopic;
    description: string;
    id: string;
    is_active: number | boolean;
    is_premium: number | boolean;
    name: string;
    sort_order: number;
  }>;

  return rows.map(mapSubject);
}

export function listFeatureModules() {
  const db = getDatabase();
  const rows = db
    .prepare(
      `
        SELECT id, subject_id, module_key, module_name, admin_notes, is_active, release_stage
        FROM feature_modules
        ORDER BY module_name ASC
      `,
    )
    .all() as Array<{
    admin_notes: string | null;
    id: string;
    is_active: number | boolean;
    module_key: string;
    module_name: string;
    release_stage: "beta" | "live" | "planned";
    subject_id: string;
  }>;

  return rows.map(mapModule);
}

function buildHouseholdSnapshot(userId: string): HouseholdSnapshot {
  const db = getDatabase();
  const user = db
    .prepare(
      `
        SELECT id, full_name, email, country, preferred_currency, created_at
        FROM users
        WHERE id = ?
      `,
    )
    .get(userId) as
    | {
        country: string | null;
        created_at: string;
        email: string;
        full_name: string;
        id: string;
        preferred_currency: string | null;
      }
    | undefined;

  if (!user) {
    throw new Error("User not found.");
  }

  return {
    parent: mapParent(user),
    child: getPrimaryChildForParent(userId),
    subjects: listSubjects(),
    modules: listFeatureModules(),
  };
}

export function registerParent(input: RegisterParentInput): AuthResult {
  const db = getDatabase();
  const email = normalizeEmail(input.email);

  const existingUser = db
    .prepare("SELECT id FROM users WHERE email = ? LIMIT 1")
    .get(email) as { id: string } | undefined;

  if (existingUser) {
    throw new Error("An account with that email already exists.");
  }

  const parentId = randomUUID();
  const childId = randomUUID();
  const now = new Date().toISOString();
  const passwordHash = hashPassword(input.password);
  const preferredCurrency = getCurrencyForCountry(input.country).currencyCode;

  db.exec("BEGIN");
  try {
    db.prepare(
      `
        INSERT INTO users
        (id, role, full_name, email, country, preferred_currency, password_hash, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
    ).run(
      parentId,
      "parent",
      input.fullName.trim(),
      email,
      input.country,
      preferredCurrency,
      passwordHash,
      now,
      now,
    );

    db.prepare(
      `
        INSERT INTO child_profiles
        (id, parent_user_id, display_name, age, avatar_key, photo_data_url, default_voice, default_voice_speed, default_pause_ms, default_level, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
    ).run(
      childId,
      parentId,
      input.childName.trim(),
      input.childAge,
      "kite",
      input.childPhotoDataUrl,
      "india",
      1,
      900,
      "beginner",
      now,
      now,
    );

    const freePlan = db
      .prepare("SELECT id FROM subscription_plans WHERE code = 'free_starter' LIMIT 1")
      .get() as { id: string } | undefined;

    if (freePlan) {
      db.prepare(
        `
          INSERT INTO user_subscriptions
          (id, user_id, plan_id, status, start_date, end_date, provider, provider_subscription_id, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `,
      ).run(randomUUID(), parentId, freePlan.id, "active", now, null, "local", null, now, now);
    }

    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }

  writeAuditLog(parentId, "parent", "register", "user", parentId, {
    childId,
    country: input.country,
    preferredCurrency,
    hasChildPhoto: Boolean(input.childPhotoDataUrl),
  });
  const session = createSessionForUser(parentId);

  return {
    household: buildHouseholdSnapshot(parentId),
    sessionToken: session.sessionToken,
    sessionExpiresAt: session.sessionExpiresAt,
  };
}

export function loginParent(input: LoginParentInput): AuthResult {
  const db = getDatabase();
  const user = db
    .prepare(
      `
        SELECT id, password_hash
        FROM users
        WHERE email = ? AND role = 'parent'
        LIMIT 1
      `,
    )
    .get(normalizeEmail(input.email)) as
    | {
        id: string;
        password_hash: string | null;
      }
    | undefined;

  if (!user?.password_hash || !verifyPassword(input.password, user.password_hash)) {
    throw new Error("Email or password is incorrect.");
  }

  writeAuditLog(user.id, "parent", "login", "user", user.id, {});
  const session = createSessionForUser(user.id);

  return {
    household: buildHouseholdSnapshot(user.id),
    sessionToken: session.sessionToken,
    sessionExpiresAt: session.sessionExpiresAt,
  };
}

export function logoutParent(sessionToken: string | null | undefined) {
  if (!sessionToken) {
    return;
  }

  const db = getDatabase();
  db.prepare("DELETE FROM auth_sessions WHERE session_token_hash = ?").run(hashSessionToken(sessionToken));
}

function getUserIdForSessionToken(sessionToken: string | null | undefined) {
  if (!sessionToken) {
    return null;
  }

  const db = getDatabase();
  const session = db
    .prepare(
      `
        SELECT id, user_id, expires_at
        FROM auth_sessions
        WHERE session_token_hash = ?
        LIMIT 1
      `,
    )
    .get(hashSessionToken(sessionToken)) as
    | {
        expires_at: string;
        id: string;
        user_id: string;
      }
    | undefined;

  if (!session) {
    return null;
  }

  if (new Date(session.expires_at).getTime() < Date.now()) {
    db.prepare("DELETE FROM auth_sessions WHERE id = ?").run(session.id);
    return null;
  }

  db.prepare("UPDATE auth_sessions SET last_seen_at = ? WHERE id = ?").run(new Date().toISOString(), session.id);
  return session.user_id;
}

export function getHouseholdForSessionToken(sessionToken: string | null | undefined) {
  const userId = getUserIdForSessionToken(sessionToken);
  if (!userId) {
    return null;
  }

  return buildHouseholdSnapshot(userId);
}

function listAnswersForSession(sessionId: string) {
  const db = getDatabase();
  const rows = db
    .prepare(
      `
        SELECT
          sq.question_index,
          sq.prompt_json,
          sq.spoken_sequence_json,
          sq.expected_answer,
          sa.answer_value,
          sa.is_correct,
          sa.response_ms
        FROM session_questions sq
        JOIN session_answers sa ON sa.session_question_id = sq.id
        WHERE sq.session_id = ?
        ORDER BY sq.question_index ASC
      `,
    )
    .all(sessionId) as Array<{
    answer_value: string;
    expected_answer: number;
    is_correct: number | boolean;
    prompt_json: string;
    question_index: number;
    response_ms: number;
    spoken_sequence_json: string;
  }>;

  return rows.map(
    (row): StoredPracticeAnswer => ({
      questionIndex: row.question_index,
      prompt: JSON.parse(row.prompt_json) as number[],
      spokenSequence: JSON.parse(row.spoken_sequence_json) as string[],
      expectedAnswer: Number(row.expected_answer),
      answerValue: row.answer_value,
      isCorrect: toBoolean(row.is_correct),
      responseMs: row.response_ms,
    }),
  );
}

export function listSessionsForSessionToken(sessionToken: string | null | undefined) {
  const userId = getUserIdForSessionToken(sessionToken);
  if (!userId) {
    return [];
  }

  const db = getDatabase();
  const rows = db
    .prepare(
      `
        SELECT
          ps.id,
          ps.child_profile_id,
          cp.display_name AS child_name,
          s.code AS topic_code,
          ps.difficulty_level,
          ps.total_questions,
          ps.number_count_per_question,
          ps.digits_per_number,
          ps.voice_type,
          ps.voice_speed,
          ps.pause_ms,
          ps.timer_enabled,
          ps.total_correct,
          ps.total_incorrect,
          ps.accuracy,
          ps.average_response_ms,
          ps.duration_ms,
          ps.created_at
        FROM practice_sessions ps
        JOIN child_profiles cp ON cp.id = ps.child_profile_id
        JOIN subjects s ON s.id = ps.subject_id
        WHERE cp.parent_user_id = ?
        ORDER BY ps.created_at DESC
      `,
    )
    .all(userId) as Array<{
    accuracy: number;
    average_response_ms: number;
    child_name: string;
    child_profile_id: string;
    created_at: string;
    difficulty_level: "beginner" | "intermediate" | "advanced";
    digits_per_number: number;
    duration_ms: number;
    id: string;
    number_count_per_question: number;
    pause_ms: number;
    timer_enabled: number | boolean;
    topic_code: PracticeTopic;
    total_correct: number;
    total_incorrect: number;
    total_questions: number;
    voice_speed: number;
    voice_type: string;
  }>;

  return rows.map(
    (row): StoredPracticeSession => ({
      id: row.id,
      childId: row.child_profile_id,
      childName: row.child_name,
      topic: row.topic_code,
      config: {
        topic: row.topic_code,
        difficulty: row.difficulty_level,
        totalQuestions: row.total_questions,
        numbersPerQuestion: row.number_count_per_question,
        digitsPerNumber: row.digits_per_number,
        voiceStyle: normalizeVoiceStyle(row.voice_type),
        voiceSpeed: Number(row.voice_speed),
        pauseMs: row.pause_ms,
        timerEnabled: toBoolean(row.timer_enabled),
      },
      summary: {
        totalCorrect: row.total_correct,
        totalIncorrect: row.total_incorrect,
        accuracy: Number(row.accuracy),
        averageResponseMs: row.average_response_ms,
        durationMs: row.duration_ms,
      },
      answers: listAnswersForSession(row.id),
      createdAt: row.created_at,
    }),
  );
}

export function summarizeAnalyticsForSessionToken(sessionToken: string | null | undefined): AnalyticsSnapshot | null {
  const sessions = listSessionsForSessionToken(sessionToken);
  if (sessions.length === 0) {
    return {
      totalSessions: 0,
      averageAccuracy: 0,
      bestTopic: "addition_subtraction",
      latestSessions: [],
    };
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
  };
}

export function savePracticeSessionForSessionToken(
  sessionToken: string | null | undefined,
  payload: NewPracticeSessionPayload,
) {
  const userId = getUserIdForSessionToken(sessionToken);
  if (!userId) {
    throw new Error("Sign in before saving practice data.");
  }

  const child = getPrimaryChildForParent(userId);
  if (!child) {
    throw new Error("Create a child profile before starting practice.");
  }

  const db = getDatabase();
  const subject = db
    .prepare("SELECT id FROM subjects WHERE code = ? LIMIT 1")
    .get(payload.config.topic) as { id: string } | undefined;

  if (!subject) {
    throw new Error("Selected subject is not available.");
  }

  const sessionId = randomUUID();
  const createdAt = payload.completedAt || new Date().toISOString();
  const score = payload.summary.totalCorrect;

  db.exec("BEGIN");
  try {
    db.prepare(
      `
        INSERT INTO practice_sessions
        (id, child_profile_id, subject_id, session_mode, difficulty_level, number_count_per_question, digits_per_number, total_questions, voice_type, voice_speed, pause_ms, timer_enabled, started_at, completed_at, total_correct, total_incorrect, score, accuracy, average_response_ms, duration_ms, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
    ).run(
      sessionId,
      child.id,
      subject.id,
      "practice",
      payload.config.difficulty,
      payload.config.numbersPerQuestion,
      payload.config.digitsPerNumber,
      payload.config.totalQuestions,
      normalizeVoiceStyle(payload.config.voiceStyle),
      payload.config.voiceSpeed,
      payload.config.pauseMs,
      payload.config.timerEnabled ? 1 : 0,
      payload.startedAt,
      payload.completedAt,
      payload.summary.totalCorrect,
      payload.summary.totalIncorrect,
      score,
      payload.summary.accuracy,
      payload.summary.averageResponseMs,
      payload.summary.durationMs,
      createdAt,
    );

    const insertQuestion = db.prepare(
      `
        INSERT INTO session_questions
        (id, session_id, question_index, prompt_json, expected_answer, spoken_sequence_json, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `,
    );

    const insertAnswer = db.prepare(
      `
        INSERT INTO session_answers
        (id, session_question_id, answer_value, is_correct, response_ms, answered_at)
        VALUES (?, ?, ?, ?, ?, ?)
      `,
    );

    for (const answer of payload.answers) {
      const questionId = randomUUID();
      insertQuestion.run(
        questionId,
        sessionId,
        answer.questionIndex,
        JSON.stringify(answer.prompt),
        answer.expectedAnswer,
        JSON.stringify(answer.spokenSequence),
        createdAt,
      );

      insertAnswer.run(
        randomUUID(),
        questionId,
        answer.answerValue,
        answer.isCorrect ? 1 : 0,
        answer.responseMs,
        createdAt,
      );
    }

    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }

  writeAuditLog(userId, "parent", "save_practice_session", "practice_session", sessionId, {
    childId: child.id,
    totalQuestions: payload.config.totalQuestions,
    topic: payload.config.topic,
  });

  return sessionId;
}
