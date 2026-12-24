-- Keep generated work on reviewable branches and associate the pull request with its mission.
alter table missions add column if not exists execution_branch text;
alter table missions add column if not exists pull_request_number integer;
alter table missions add column if not exists pull_request_url text;
alter table missions add column if not exists generated_commit_sha text;
alter table missions add column if not exists executed_at timestamptz;
alter table missions drop constraint if exists missions_status_check;
alter table missions add constraint missions_status_check check (status in ('queued','planning','planned','running','waiting_approval','pr_open','completed','failed','cancelled'));
