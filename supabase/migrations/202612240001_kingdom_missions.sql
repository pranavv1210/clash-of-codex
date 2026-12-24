-- Persist actual kingdom missions and append-only mission event history.
create table if not exists missions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  repository_id uuid not null references repositories(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 96),
  description text not null check (char_length(description) between 3 and 10000),
  status text not null default 'queued' check (status in ('queued','planning','running','waiting_approval','completed','failed','cancelled')),
  priority text not null default 'normal' check (priority in ('low','normal','high','critical')),
  execution_mode text not null default 'cloud' check (execution_mode in ('cloud','local')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists missions_repo_created on missions(user_id, repository_id, created_at desc);
alter table missions enable row level security;
drop policy if exists missions_own on missions;
create policy missions_own on missions using (user_id = current_setting('app.user_id', true)::uuid) with check (user_id = current_setting('app.user_id', true)::uuid);

create table if not exists mission_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  mission_id uuid not null references missions(id) on delete cascade,
  event_type text not null,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists mission_events_mission_created on mission_events(user_id, mission_id, created_at);
alter table mission_events enable row level security;
drop policy if exists mission_events_own on mission_events;
create policy mission_events_own on mission_events using (user_id = current_setting('app.user_id', true)::uuid) with check (user_id = current_setting('app.user_id', true)::uuid);
