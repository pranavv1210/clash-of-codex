-- Persist the Architect plan on each mission.
alter table missions add column if not exists plan jsonb;
alter table missions add column if not exists planned_at timestamptz;
alter table missions drop constraint if exists missions_status_check;
alter table missions add constraint missions_status_check check (status in ('queued','planning','planned','running','waiting_approval','completed','failed','cancelled'));
