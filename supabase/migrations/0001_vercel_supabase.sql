create extension if not exists pgcrypto;

create table if not exists public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'parent',
  full_name text not null,
  email text not null unique,
  country text,
  preferred_currency text,
  password_hash text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.child_profiles (
  id uuid primary key default gen_random_uuid(),
  parent_user_id uuid not null references public.users(id) on delete cascade,
  display_name text not null,
  age integer,
  avatar_key text,
  photo_data_url text,
  default_voice text not null,
  default_voice_speed numeric(4, 2) not null default 1,
  default_pause_ms integer not null default 900,
  default_level text not null default 'beginner',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.subscription_plans (
  id uuid primary key,
  code text not null unique,
  name text not null,
  billing_interval text not null,
  price_amount numeric(10, 2) not null,
  currency text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.user_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  plan_id uuid not null references public.subscription_plans(id),
  status text not null,
  start_date timestamptz not null,
  end_date timestamptz,
  provider text,
  provider_subscription_id text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.subjects (
  id uuid primary key,
  code text not null unique,
  name text not null,
  description text,
  is_active boolean not null default true,
  is_premium boolean not null default false,
  sort_order integer not null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.feature_modules (
  id uuid primary key,
  subject_id uuid not null references public.subjects(id) on delete cascade,
  module_key text not null unique,
  module_name text not null,
  admin_notes text,
  is_active boolean not null default true,
  release_stage text not null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.practice_sessions (
  id uuid primary key default gen_random_uuid(),
  child_profile_id uuid not null references public.child_profiles(id) on delete cascade,
  subject_id uuid not null references public.subjects(id),
  session_mode text not null,
  difficulty_level text not null,
  number_count_per_question integer not null,
  digits_per_number integer not null,
  total_questions integer not null,
  voice_type text not null,
  voice_speed numeric(4, 2) not null,
  pause_ms integer not null,
  timer_enabled boolean not null default false,
  started_at timestamptz not null,
  completed_at timestamptz,
  total_correct integer not null default 0,
  total_incorrect integer not null default 0,
  score numeric(10, 2) not null default 0,
  accuracy numeric(5, 2) not null default 0,
  average_response_ms integer,
  duration_ms integer,
  created_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.session_questions (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.practice_sessions(id) on delete cascade,
  question_index integer not null,
  prompt_json jsonb not null,
  expected_answer numeric(12, 2) not null,
  spoken_sequence_json jsonb not null,
  created_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.session_answers (
  id uuid primary key default gen_random_uuid(),
  session_question_id uuid not null references public.session_questions(id) on delete cascade,
  answer_value text not null,
  is_correct boolean not null,
  response_ms integer,
  answered_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_user_id uuid references public.users(id) on delete set null,
  actor_role text not null,
  action text not null,
  entity_type text not null,
  entity_id text,
  metadata_json jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_child_profiles_parent_user_id
  on public.child_profiles(parent_user_id);

create index if not exists idx_user_subscriptions_user_id
  on public.user_subscriptions(user_id);

create index if not exists idx_practice_sessions_child_profile_id
  on public.practice_sessions(child_profile_id);

create index if not exists idx_practice_sessions_created_at
  on public.practice_sessions(created_at desc);

create index if not exists idx_session_questions_session_id
  on public.session_questions(session_id);

create index if not exists idx_session_answers_session_question_id
  on public.session_answers(session_question_id);

create index if not exists idx_audit_logs_actor_user_id
  on public.audit_logs(actor_user_id);

alter table public.users enable row level security;
alter table public.child_profiles enable row level security;
alter table public.user_subscriptions enable row level security;
alter table public.subjects enable row level security;
alter table public.feature_modules enable row level security;
alter table public.practice_sessions enable row level security;
alter table public.session_questions enable row level security;
alter table public.session_answers enable row level security;
alter table public.audit_logs enable row level security;

create policy "users_select_own_profile"
  on public.users
  for select
  to authenticated
  using (id = auth.uid());

create policy "users_insert_own_profile"
  on public.users
  for insert
  to authenticated
  with check (id = auth.uid());

create policy "users_update_own_profile"
  on public.users
  for update
  to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

create policy "child_profiles_manage_own_household"
  on public.child_profiles
  for all
  to authenticated
  using (parent_user_id = auth.uid())
  with check (parent_user_id = auth.uid());

create policy "user_subscriptions_select_own_subscription"
  on public.user_subscriptions
  for select
  to authenticated
  using (user_id = auth.uid());

create policy "subjects_public_read_active"
  on public.subjects
  for select
  to anon, authenticated
  using (is_active = true);

create policy "feature_modules_public_read_active"
  on public.feature_modules
  for select
  to anon, authenticated
  using (is_active = true);

create policy "practice_sessions_manage_own_household"
  on public.practice_sessions
  for all
  to authenticated
  using (
    exists (
      select 1
      from public.child_profiles cp
      where cp.id = child_profile_id
        and cp.parent_user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1
      from public.child_profiles cp
      where cp.id = child_profile_id
        and cp.parent_user_id = auth.uid()
    )
  );

create policy "session_questions_manage_own_household"
  on public.session_questions
  for all
  to authenticated
  using (
    exists (
      select 1
      from public.practice_sessions ps
      join public.child_profiles cp on cp.id = ps.child_profile_id
      where ps.id = session_id
        and cp.parent_user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1
      from public.practice_sessions ps
      join public.child_profiles cp on cp.id = ps.child_profile_id
      where ps.id = session_id
        and cp.parent_user_id = auth.uid()
    )
  );

create policy "session_answers_manage_own_household"
  on public.session_answers
  for all
  to authenticated
  using (
    exists (
      select 1
      from public.session_questions sq
      join public.practice_sessions ps on ps.id = sq.session_id
      join public.child_profiles cp on cp.id = ps.child_profile_id
      where sq.id = session_question_id
        and cp.parent_user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1
      from public.session_questions sq
      join public.practice_sessions ps on ps.id = sq.session_id
      join public.child_profiles cp on cp.id = ps.child_profile_id
      where sq.id = session_question_id
        and cp.parent_user_id = auth.uid()
    )
  );

create policy "audit_logs_select_own_events"
  on public.audit_logs
  for select
  to authenticated
  using (actor_user_id = auth.uid());

insert into public.subscription_plans
  (id, code, name, billing_interval, price_amount, currency, is_active)
values
  ('45d0f073-b96f-46d8-a689-89e511f25085', 'free_starter', 'Free Starter', 'free', 0, 'USD', true),
  ('67d503db-a70f-4c62-b531-327c4c521517', 'premium_family', 'Premium Family', 'monthly', 12, 'USD', true)
on conflict (code) do update
set
  name = excluded.name,
  billing_interval = excluded.billing_interval,
  price_amount = excluded.price_amount,
  currency = excluded.currency,
  is_active = excluded.is_active;

insert into public.subjects
  (id, code, name, description, is_active, is_premium, sort_order)
values
  ('a2be4eff-d58d-4dd7-9678-4c87f5baab31', 'addition_subtraction', 'Addition & Subtraction', 'Core abacus drills for daily mental math practice.', true, false, 1),
  ('f43149f1-b410-4715-a16d-dae61ce2f836', 'multiplication', 'Multiplication', 'Progressive multiplication challenges with spoken prompts.', true, false, 2),
  ('b0721f67-7d0b-4363-a516-cdf51a1d9bc7', 'division', 'Division', 'Division sessions with clean pacing for abacus learners.', true, false, 3),
  ('ff3774d0-37f4-40e0-a9e2-0707650f569a', 'square_roots', 'Square Roots', 'Advanced root recognition and answer speed practice.', true, true, 4),
  ('4e443a2f-4518-43db-8d66-8f4f59d3071f', 'cube_roots', 'Cube Roots', 'Advanced cube root drills for high-level students.', true, true, 5)
on conflict (code) do update
set
  name = excluded.name,
  description = excluded.description,
  is_active = excluded.is_active,
  is_premium = excluded.is_premium,
  sort_order = excluded.sort_order,
  updated_at = timezone('utc', now());

insert into public.feature_modules
  (id, subject_id, module_key, module_name, admin_notes, is_active, release_stage)
values
  ('6cf9e67d-f3a9-460a-b25c-e8ab43bc18bd', 'a2be4eff-d58d-4dd7-9678-4c87f5baab31', 'guided_voice_v1', 'Guided Voice Practice', 'Launch-ready voice flow for daily drills.', true, 'live'),
  ('c6db7df1-28d4-457c-b9e4-84a6febd96c8', 'f43149f1-b410-4715-a16d-dae61ce2f836', 'speed_builder_v1', 'Speed Builder', 'Good premium upsell candidate after core fluency.', true, 'beta'),
  ('188e59ad-f9ef-491a-9d4f-7099af834841', 'ff3774d0-37f4-40e0-a9e2-0707650f569a', 'root_mastery_v1', 'Root Mastery', 'Planned advanced module for premium subscribers.', true, 'planned')
on conflict (module_key) do update
set
  subject_id = excluded.subject_id,
  module_name = excluded.module_name,
  admin_notes = excluded.admin_notes,
  is_active = excluded.is_active,
  release_stage = excluded.release_stage,
  updated_at = timezone('utc', now());
