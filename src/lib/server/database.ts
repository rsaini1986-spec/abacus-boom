import "server-only";

import { mkdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { randomUUID } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import { getCurrencyForCountry } from "@/lib/profile/localization";

let database: DatabaseSync | null = null;

const seedSubjects = [
  {
    code: "addition_subtraction",
    name: "Addition & Subtraction",
    description: "Core abacus drills for daily mental math practice.",
    isPremium: 0,
    sortOrder: 1,
  },
  {
    code: "multiplication",
    name: "Multiplication",
    description: "Progressive multiplication challenges with spoken prompts.",
    isPremium: 0,
    sortOrder: 2,
  },
  {
    code: "division",
    name: "Division",
    description: "Division sessions with clean pacing for abacus learners.",
    isPremium: 0,
    sortOrder: 3,
  },
  {
    code: "square_roots",
    name: "Square Roots",
    description: "Advanced root recognition and answer speed practice.",
    isPremium: 1,
    sortOrder: 4,
  },
  {
    code: "cube_roots",
    name: "Cube Roots",
    description: "Advanced cube root drills for high-level students.",
    isPremium: 1,
    sortOrder: 5,
  },
];

const seedModules = [
  {
    moduleKey: "guided_voice_v1",
    moduleName: "Guided Voice Practice",
    subjectCode: "addition_subtraction",
    adminNotes: "Launch-ready voice flow for daily drills.",
    releaseStage: "live",
  },
  {
    moduleKey: "speed_builder_v1",
    moduleName: "Speed Builder",
    subjectCode: "multiplication",
    adminNotes: "Good premium upsell candidate after core fluency.",
    releaseStage: "beta",
  },
  {
    moduleKey: "root_mastery_v1",
    moduleName: "Root Mastery",
    subjectCode: "square_roots",
    adminNotes: "Planned advanced module for premium subscribers.",
    releaseStage: "planned",
  },
];

function getDatabasePath() {
  const explicitFilePath = process.env.SQLITE_DB_PATH?.trim();
  if (explicitFilePath) {
    mkdirSync(dirname(explicitFilePath), { recursive: true });
    return explicitFilePath;
  }

  const volumeDirectory =
    process.env.DATA_DIR?.trim() ||
    process.env.RAILWAY_VOLUME_MOUNT_PATH?.trim() ||
    join(process.cwd(), "data");

  mkdirSync(volumeDirectory, { recursive: true });
  return join(volumeDirectory, "abacus-bloom.sqlite");
}

function seedDatabase(db: DatabaseSync) {
  const now = new Date().toISOString();

  const insertPlan = db.prepare(
    `
      INSERT OR IGNORE INTO subscription_plans
      (id, code, name, billing_interval, price_amount, currency, is_active, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `,
  );

  insertPlan.run(randomUUID(), "free_starter", "Free Starter", "free", 0, "USD", 1, now);
  insertPlan.run(randomUUID(), "premium_family", "Premium Family", "monthly", 12, "USD", 1, now);

  const insertSubject = db.prepare(
    `
      INSERT OR IGNORE INTO subjects
      (id, code, name, description, is_active, is_premium, sort_order, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `,
  );

  for (const subject of seedSubjects) {
    insertSubject.run(
      randomUUID(),
      subject.code,
      subject.name,
      subject.description,
      1,
      subject.isPremium,
      subject.sortOrder,
      now,
      now,
    );
  }

  const subjectIdByCode = new Map<string, string>();
  const subjectRows = db
    .prepare("SELECT id, code FROM subjects")
    .all() as Array<{ code: string; id: string }>;
  for (const row of subjectRows) {
    subjectIdByCode.set(row.code, row.id);
  }

  const insertModule = db.prepare(
    `
      INSERT OR IGNORE INTO feature_modules
      (id, subject_id, module_key, module_name, admin_notes, is_active, release_stage, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `,
  );

  for (const module of seedModules) {
    const subjectId = subjectIdByCode.get(module.subjectCode);
    if (!subjectId) {
      continue;
    }

    insertModule.run(
      randomUUID(),
      subjectId,
      module.moduleKey,
      module.moduleName,
      module.adminNotes,
      1,
      module.releaseStage,
      now,
      now,
    );
  }
}

function hasColumn(db: DatabaseSync, tableName: string, columnName: string) {
  const rows = db.prepare(`PRAGMA table_info(${tableName})`).all() as Array<{ name: string }>;
  return rows.some((row) => row.name === columnName);
}

function ensureSchemaUpgrades(db: DatabaseSync) {
  if (!hasColumn(db, "users", "preferred_currency")) {
    db.exec("ALTER TABLE users ADD COLUMN preferred_currency varchar(12)");
  }

  if (!hasColumn(db, "child_profiles", "photo_data_url")) {
    db.exec("ALTER TABLE child_profiles ADD COLUMN photo_data_url text");
  }
}

function normalizeLegacyVoicePreferences(db: DatabaseSync) {
  db.prepare(
    `
      UPDATE child_profiles
      SET default_voice = 'india'
      WHERE lower(default_voice) IN ('male', 'female', 'en-in')
    `,
  ).run();

  db.prepare(
    `
      UPDATE child_profiles
      SET default_voice = 'us'
      WHERE lower(default_voice) = 'en-us'
    `,
  ).run();

  db.prepare(
    `
      UPDATE child_profiles
      SET default_voice = 'uk'
      WHERE lower(default_voice) = 'en-gb'
    `,
  ).run();

  db.prepare(
    `
      UPDATE practice_sessions
      SET voice_type = 'india'
      WHERE lower(voice_type) IN ('male', 'female', 'en-in')
    `,
  ).run();

  db.prepare(
    `
      UPDATE practice_sessions
      SET voice_type = 'us'
      WHERE lower(voice_type) = 'en-us'
    `,
  ).run();

  db.prepare(
    `
      UPDATE practice_sessions
      SET voice_type = 'uk'
      WHERE lower(voice_type) = 'en-gb'
    `,
  ).run();
}

function normalizeProfilePreferences(db: DatabaseSync) {
  const users = db
    .prepare(
      `
        SELECT id, country, preferred_currency
        FROM users
        WHERE role = 'parent'
      `,
    )
    .all() as Array<{
    country: string | null;
    id: string;
    preferred_currency: string | null;
  }>;

  const updateCurrency = db.prepare(
    `
      UPDATE users
      SET preferred_currency = ?
      WHERE id = ?
    `,
  );

  for (const user of users) {
    if (user.preferred_currency) {
      continue;
    }

    const derivedCurrency = getCurrencyForCountry(user.country).currencyCode;
    updateCurrency.run(derivedCurrency, user.id);
  }
}

export function getDatabase() {
  if (database) {
    return database;
  }

  const db = new DatabaseSync(getDatabasePath(), { timeout: 1000 });
  db.exec("PRAGMA foreign_keys = ON;");
  db.exec(readFileSync(join(process.cwd(), "db", "schema.sql"), "utf8"));
  ensureSchemaUpgrades(db);
  seedDatabase(db);
  normalizeLegacyVoicePreferences(db);
  normalizeProfilePreferences(db);
  database = db;
  return db;
}
