-- AWS SAA-C03 Exam Tutor — relational schema (Supabase/Postgres).
-- The deployed app currently persists the same shape as a private Vercel Blob
-- JSON document (see lib/db.js). Run this migration and point the data layer
-- at Supabase to move to Postgres; table/column names match the JSON document.
-- Prefixed saa_* tables so this can share a project with other apps safely.

create table if not exists public.saa_users (
  id uuid primary key default gen_random_uuid(),
  saa_id text unique not null,               -- SAA-0001, SAA-0002, ...
  name text not null,
  email text unique not null,
  password_hash text not null,               -- scrypt, per-user salt
  salt text not null,
  is_admin boolean not null default false,   -- first registered account = admin/owner
  created_at timestamptz not null default now(),
  last_active_at timestamptz
);

create table if not exists public.saa_sessions (
  token_hash text primary key,               -- sha256 of the cookie token
  user_id uuid not null references public.saa_users(id) on delete cascade,
  expires_at timestamptz not null
);

create table if not exists public.saa_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.saa_users(id) on delete cascade,
  exam_date date not null,
  hours_per_day numeric not null,
  mode text not null check (mode in ('cram','builder','deep')),
  seeded boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.saa_tasks (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references public.saa_plans(id) on delete cascade,
  user_id uuid not null references public.saa_users(id) on delete cascade,
  date date not null,
  title text not null,
  minutes int not null,
  domain text not null check (domain in ('secure','resilient','performing','cost')),
  done boolean not null default false,
  done_at timestamptz
);

create table if not exists public.saa_flashcard_progress (
  user_id uuid not null references public.saa_users(id) on delete cascade,
  card_id text not null,
  status text not null check (status in ('known','learning')),
  updated_at timestamptz not null default now(),
  primary key (user_id, card_id)
);

create table if not exists public.saa_custom_cards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.saa_users(id) on delete cascade,
  front text not null,
  back text not null,
  domain text not null default 'secure',
  created_at timestamptz not null default now()
);

create table if not exists public.saa_quiz_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.saa_users(id) on delete cascade,
  score int not null,
  total int not null,
  by_domain jsonb not null default '{}'::jsonb,
  answers jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.saa_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.saa_users(id) on delete cascade,
  type text not null,
  detail text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists saa_tasks_user_date_idx on public.saa_tasks (user_id, date);
create index if not exists saa_events_user_created_idx on public.saa_events (user_id, created_at desc);
create index if not exists saa_quiz_attempts_user_idx on public.saa_quiz_attempts (user_id, created_at desc);

-- Row Level Security: no anon/authenticated policies are created, so only the
-- service-role key (server-side API routes) can read or write. Never expose
-- the service-role key to the browser.
alter table public.saa_users enable row level security;
alter table public.saa_sessions enable row level security;
alter table public.saa_plans enable row level security;
alter table public.saa_tasks enable row level security;
alter table public.saa_flashcard_progress enable row level security;
alter table public.saa_custom_cards enable row level security;
alter table public.saa_quiz_attempts enable row level security;
alter table public.saa_events enable row level security;
