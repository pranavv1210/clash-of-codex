-- Provider connections are user-scoped; credentials are encrypted before persistence.
create table if not exists provider_connections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  provider_type text not null check (provider_type in ('openai','anthropic','openai_compatible')),
  name text not null check (char_length(name) between 1 and 80),
  api_base_url text,
  api_key_encrypted text not null,
  enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(user_id, name)
);
create index if not exists provider_connections_user_created on provider_connections(user_id, created_at desc);
alter table provider_connections enable row level security;
drop policy if exists provider_connections_own on provider_connections;
create policy provider_connections_own on provider_connections using (user_id = current_setting('app.user_id', true)::uuid) with check (user_id = current_setting('app.user_id', true)::uuid);

create table if not exists agent_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  repository_id uuid not null references repositories(id) on delete cascade,
  role text not null check (role in ('architect','builder','researcher','tester','reviewer','devops')),
  display_name text not null,
  description text not null,
  enabled boolean not null default true,
  provider_connection_id uuid references provider_connections(id) on delete set null,
  model_id text,
  sort_order smallint not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(repository_id, role)
);
create index if not exists agent_profiles_repo_sort on agent_profiles(user_id, repository_id, sort_order);
alter table agent_profiles enable row level security;
drop policy if exists agent_profiles_own on agent_profiles;
create policy agent_profiles_own on agent_profiles using (user_id = current_setting('app.user_id', true)::uuid) with check (user_id = current_setting('app.user_id', true)::uuid);

create or replace function seed_repository_agent_profiles() returns trigger language plpgsql as $$
begin
  insert into agent_profiles(user_id,repository_id,role,display_name,description,sort_order) values
    (new.user_id,new.id,'architect','Architect','Plans engineering work and understands the repository.',1),
    (new.user_id,new.id,'builder','Builder','Implements approved code changes.',2),
    (new.user_id,new.id,'researcher','Researcher','Investigates documentation, libraries and technical options.',3),
    (new.user_id,new.id,'tester','Tester','Validates changes with automated and manual checks.',4),
    (new.user_id,new.id,'reviewer','Reviewer','Reviews code quality, correctness and security.',5),
    (new.user_id,new.id,'devops','DevOps','Prepares and monitors authorized delivery workflows.',6)
  on conflict(repository_id,role) do nothing;
  return new;
end;
$$;
drop trigger if exists repositories_seed_agent_profiles on repositories;
create trigger repositories_seed_agent_profiles after insert on repositories for each row execute function seed_repository_agent_profiles();

insert into agent_profiles(user_id,repository_id,role,display_name,description,sort_order)
select r.user_id,r.id,v.role,v.display_name,v.description,v.sort_order
from repositories r cross join (values
  ('architect','Architect','Plans engineering work and understands the repository.',1),
  ('builder','Builder','Implements approved code changes.',2),
  ('researcher','Researcher','Investigates documentation, libraries and technical options.',3),
  ('tester','Tester','Validates changes with automated and manual checks.',4),
  ('reviewer','Reviewer','Reviews code quality, correctness and security.',5),
  ('devops','DevOps','Prepares and monitors authorized delivery workflows.',6)
) as v(role,display_name,description,sort_order)
on conflict(repository_id,role) do nothing;
