-- One-time local runner pairing and authenticated heartbeat records.
create table if not exists runtime_pairing_codes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  repository_id uuid not null references repositories(id) on delete cascade,
  code_hash text not null unique,
  device_name text not null check (char_length(device_name) between 1 and 80),
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists runtime_pairing_codes_active on runtime_pairing_codes(code_hash, expires_at) where used_at is null;
alter table runtime_pairing_codes enable row level security;
drop policy if exists runtime_pairing_codes_own on runtime_pairing_codes;
create policy runtime_pairing_codes_own on runtime_pairing_codes
  using (user_id = current_setting('app.user_id', true)::uuid)
  with check (user_id = current_setting('app.user_id', true)::uuid);

create table if not exists runtime_devices (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  repository_id uuid not null references repositories(id) on delete cascade,
  device_name text not null check (char_length(device_name) between 1 and 80),
  token_hash text not null unique,
  runner_version text not null default '1.0.0',
  platform text,
  hostname text,
  last_seen_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists runtime_devices_repo_seen on runtime_devices(user_id, repository_id, last_seen_at desc);
alter table runtime_devices enable row level security;
drop policy if exists runtime_devices_own on runtime_devices;
create policy runtime_devices_own on runtime_devices
  using (user_id = current_setting('app.user_id', true)::uuid)
  with check (user_id = current_setting('app.user_id', true)::uuid);
