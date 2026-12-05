-- Local candidate. Apply to an isolated environment before any authorized production change.
begin;

alter table connect.class_weekly_patterns
  add column if not exists campus_room_id varchar(32);
alter table connect.lesson_schedules
  add column if not exists campus_room_id varchar(32);

create or replace function connect.inherit_campus_room()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.campus_room_id is null and new.connect_class_weekly_pattern_id is not null then
    select pattern.campus_room_id into new.campus_room_id
      from connect.class_weekly_patterns pattern
      where pattern.id = new.connect_class_weekly_pattern_id;
  end if;
  return new;
end;
$$;

revoke all on function connect.inherit_campus_room() from public, anon, authenticated;
drop trigger if exists inherit_campus_room on connect.lesson_schedules;
create trigger inherit_campus_room before insert on connect.lesson_schedules
  for each row execute function connect.inherit_campus_room();

notify pgrst, 'reload schema';
commit;
