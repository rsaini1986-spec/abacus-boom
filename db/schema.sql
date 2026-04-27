-- Vendor-neutral starting schema.
-- The app currently runs on SQLite locally, but this structure is intentionally
-- portable enough to move to PostgreSQL or MySQL later.

create table if not exists users (
  id varchar(64) primary key,
  role varchar(20) not null,
  full_name varchar(120) not null,
  email varchar(190) not null unique,
  country varchar(80),
  preferred_currency varchar(12),
  password_hash varchar(255),
  created_at timestamp not null,
  updated_at timestamp not null
);

create table if not exists auth_sessions (
  id varchar(64) primary key,
  user_id varchar(64) not null references users(id),
  session_token_hash varchar(128) not null unique,
  expires_at timestamp not null,
  created_at timestamp not null,
  last_seen_at timestamp not null
);

create table if not exists child_profiles (
  id varchar(64) primary key,
  parent_user_id varchar(64) not null references users(id),
  display_name varchar(80) not null,
  age integer,
  avatar_key varchar(80),
  photo_data_url text,
  default_voice varchar(20) not null,
  default_voice_speed decimal(4, 2) not null,
  default_pause_ms integer not null,
  default_level varchar(20) not null,
  created_at timestamp not null,
  updated_at timestamp not null
);

create table if not exists subscription_plans (
  id varchar(64) primary key,
  code varchar(80) not null unique,
  name varchar(120) not null,
  billing_interval varchar(20) not null,
  price_amount decimal(10, 2) not null,
  currency varchar(12) not null,
  is_active boolean not null,
  created_at timestamp not null
);

create table if not exists user_subscriptions (
  id varchar(64) primary key,
  user_id varchar(64) not null references users(id),
  plan_id varchar(64) not null references subscription_plans(id),
  status varchar(20) not null,
  start_date timestamp not null,
  end_date timestamp,
  provider varchar(80),
  provider_subscription_id varchar(120),
  created_at timestamp not null,
  updated_at timestamp not null
);

create table if not exists subjects (
  id varchar(64) primary key,
  code varchar(80) not null unique,
  name varchar(120) not null,
  description text,
  is_active boolean not null,
  is_premium boolean not null,
  sort_order integer not null,
  created_at timestamp not null,
  updated_at timestamp not null
);

create table if not exists feature_modules (
  id varchar(64) primary key,
  subject_id varchar(64) not null references subjects(id),
  module_key varchar(80) not null unique,
  module_name varchar(120) not null,
  admin_notes text,
  is_active boolean not null,
  release_stage varchar(20) not null,
  created_at timestamp not null,
  updated_at timestamp not null
);

create table if not exists practice_sessions (
  id varchar(64) primary key,
  child_profile_id varchar(64) not null references child_profiles(id),
  subject_id varchar(64) not null references subjects(id),
  session_mode varchar(30) not null,
  difficulty_level varchar(20) not null,
  number_count_per_question integer not null,
  digits_per_number integer not null,
  total_questions integer not null,
  voice_type varchar(20) not null,
  voice_speed decimal(4, 2) not null,
  pause_ms integer not null,
  timer_enabled boolean not null,
  started_at timestamp not null,
  completed_at timestamp,
  total_correct integer not null,
  total_incorrect integer not null,
  score decimal(10, 2) not null,
  accuracy decimal(5, 2) not null,
  average_response_ms integer,
  duration_ms integer,
  created_at timestamp not null
);

create table if not exists session_questions (
  id varchar(64) primary key,
  session_id varchar(64) not null references practice_sessions(id),
  question_index integer not null,
  prompt_json text not null,
  expected_answer decimal(12, 2) not null,
  spoken_sequence_json text not null,
  created_at timestamp not null
);

create table if not exists session_answers (
  id varchar(64) primary key,
  session_question_id varchar(64) not null references session_questions(id),
  answer_value varchar(64) not null,
  is_correct boolean not null,
  response_ms integer,
  answered_at timestamp not null
);

create table if not exists audit_logs (
  id varchar(64) primary key,
  actor_user_id varchar(64) references users(id),
  actor_role varchar(20) not null,
  action varchar(80) not null,
  entity_type varchar(80) not null,
  entity_id varchar(64),
  metadata_json text not null,
  created_at timestamp not null
);
