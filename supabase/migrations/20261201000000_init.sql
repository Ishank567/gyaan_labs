-- Gyaan Labs initial schema: content (public read, admin write) and per-user progress (owner only).

-- ---------- Profiles and roles ----------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  role text not null default 'student' check (role in ('student', 'editor', 'admin')),
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;

create or replace function public.is_editor() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role in ('editor', 'admin'));
$$;

create policy "read own profile" on public.profiles for select using (id = auth.uid() or public.is_editor());
create policy "update own profile" on public.profiles for update using (id = auth.uid()) with check (id = auth.uid());

-- Students cannot promote themselves: role changes only via SQL editor or service role.
-- Runs as the caller (not security definer) so current_user reflects who is making the change.
create or replace function public.protect_role() returns trigger
language plpgsql set search_path = public as $$
begin
  if new.role is distinct from old.role and coalesce(auth.role(), '') <> 'service_role' and current_user <> 'postgres' then
    raise exception 'role can only be changed by an administrator';
  end if;
  return new;
end $$;
create trigger profiles_protect_role before update on public.profiles for each row execute function public.protect_role();

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1)))
  on conflict (id) do nothing;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- ---------- Content ----------
create table public.exams (
  id text primary key check (id ~ '^[a-z0-9-]+$'),
  name text not null,
  full_name text not null,
  duration text not null,
  marking text not null,
  subjects text[] not null default '{}',
  pattern jsonb not null default '[]'
);

create table public.syllabus_topics (
  id bigint generated always as identity primary key,
  exam text not null references public.exams (id) on delete cascade,
  subject text not null,
  topic text not null,
  note text not null default '',
  weight text check (weight in ('High', 'Medium', 'Low')),
  sort_order int not null default 0,
  unique (exam, subject, topic)
);

create table public.questions (
  id text primary key check (id ~ '^[A-Za-z0-9-]+$'),
  exam text not null references public.exams (id) on delete cascade,
  subject text not null,
  topic text not null,
  question text not null check (length(question) between 5 and 2000),
  options text[] not null check (array_length(options, 1) = 4),
  answer smallint not null check (answer between 0 and 3),
  explanation text not null default '',
  source text,
  status text not null default 'published' check (status in ('draft', 'review', 'published')),
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index questions_exam_subject_topic on public.questions (exam, subject, topic) where status = 'published';

create table public.mocks (
  id text primary key,
  exam text not null references public.exams (id) on delete cascade,
  name text not null,
  minutes int not null check (minutes between 1 and 300),
  positive numeric(4, 2) not null default 2,
  negative numeric(4, 2) not null default 0.5,
  question_ids text[] not null default '{}',
  published boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.affairs (
  id text primary key,
  category text not null,
  title text not null,
  body text not null,
  check_question jsonb not null,
  exams text[] not null default '{ssc,upsc}',
  published_on date not null default current_date,
  source text,
  published boolean not null default false,
  created_at timestamptz not null default now()
);
create index affairs_published_on on public.affairs (published_on desc) where published;

create or replace function public.touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;
create trigger questions_touch before update on public.questions for each row execute function public.touch_updated_at();

alter table public.exams enable row level security;
alter table public.syllabus_topics enable row level security;
alter table public.questions enable row level security;
alter table public.mocks enable row level security;
alter table public.affairs enable row level security;

create policy "public read exams" on public.exams for select using (true);
create policy "public read syllabus" on public.syllabus_topics for select using (true);
create policy "public read questions" on public.questions for select using (status = 'published' or public.is_editor());
create policy "public read mocks" on public.mocks for select using (published or public.is_editor());
create policy "public read affairs" on public.affairs for select using (published or public.is_editor());

create policy "editors write exams" on public.exams for all using (public.is_editor()) with check (public.is_editor());
create policy "editors write syllabus" on public.syllabus_topics for all using (public.is_editor()) with check (public.is_editor());
create policy "editors write questions" on public.questions for all using (public.is_editor()) with check (public.is_editor());
create policy "editors write mocks" on public.mocks for all using (public.is_editor()) with check (public.is_editor());
create policy "editors write affairs" on public.affairs for all using (public.is_editor()) with check (public.is_editor());

-- ---------- Per-user progress ----------
create table public.user_progress (
  user_id uuid primary key references auth.users (id) on delete cascade,
  data jsonb not null default '{}',
  updated_at timestamptz not null default now(),
  constraint progress_size check (pg_column_size(data) < 512000)
);
alter table public.user_progress enable row level security;
create policy "own progress" on public.user_progress for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create table public.mock_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  exam text not null,
  mock_id text not null,
  score numeric(7, 2) not null,
  max_score numeric(7, 2) not null,
  correct int not null,
  wrong int not null,
  skipped int not null,
  pct int not null,
  accuracy int not null,
  time_used_ms int not null,
  responses jsonb not null default '[]',
  created_at timestamptz not null default now()
);
create index mock_attempts_user on public.mock_attempts (user_id, created_at desc);
alter table public.mock_attempts enable row level security;
create policy "own attempts read" on public.mock_attempts for select using (user_id = auth.uid());
create policy "own attempts insert" on public.mock_attempts for insert with check (user_id = auth.uid());
create policy "own attempts delete" on public.mock_attempts for delete using (user_id = auth.uid());
