-- Phase 3: persistent repository scans and derived city snapshots.
create table if not exists repository_city_scans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  repository_id uuid not null references repositories(id) on delete cascade,
  scanned_commit_sha text not null,
  scanned_branch text not null,
  scan_status text not null default 'complete' check (scan_status in ('complete','truncated')),
  snapshot jsonb not null,
  file_count integer not null default 0 check (file_count >= 0),
  directory_count integer not null default 0 check (directory_count >= 0),
  total_bytes bigint not null default 0 check (total_bytes >= 0),
  scanned_at timestamptz not null default now(),
  unique(user_id, repository_id)
);
create index if not exists repository_city_scans_user_scanned_at
  on repository_city_scans(user_id, scanned_at desc);
alter table repository_city_scans enable row level security;
drop policy if exists repository_city_scans_own on repository_city_scans;
create policy repository_city_scans_own on repository_city_scans
  using (user_id = current_setting('app.user_id', true)::uuid)
  with check (user_id = current_setting('app.user_id', true)::uuid);
