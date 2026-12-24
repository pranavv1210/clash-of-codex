-- Record which agent is actively handling a real mission.
alter table missions add column if not exists active_role text;
alter table missions drop constraint if exists missions_active_role_check;
alter table missions add constraint missions_active_role_check check (
  active_role is null or active_role in ('architect','builder','researcher','tester','reviewer','devops')
);
