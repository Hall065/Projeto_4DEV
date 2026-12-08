begin;

alter table connect.class_weekly_patterns enable row level security;
alter table connect.lesson_schedules enable row level security;

revoke all privileges on connect.class_weekly_patterns, connect.lesson_schedules,
    public.connect_class_weekly_patterns, public.connect_lesson_schedules from public, anon;

create policy class_weekly_patterns_read_class
on connect.class_weekly_patterns
for select to authenticated
using (hub.is_active_user() and exists (
    select 1 from connect.turmas where turmas.id = class_weekly_patterns.connect_class_id
));

create policy lesson_schedules_read_class
on connect.lesson_schedules
for select to authenticated
using (hub.is_active_user() and exists (
    select 1 from connect.turmas where turmas.id = lesson_schedules.connect_class_id
));

create policy class_weekly_patterns_manage_calendar
on connect.class_weekly_patterns
for all to authenticated
using (hub.is_active_user() and hub.current_user_role()::text in ('admin', 'secretaria', 'connect_secretaria'))
with check (hub.is_active_user() and hub.current_user_role()::text in ('admin', 'secretaria', 'connect_secretaria'));

create policy lesson_schedules_manage_calendar
on connect.lesson_schedules
for all to authenticated
using (hub.is_active_user() and hub.current_user_role()::text in ('admin', 'secretaria', 'connect_secretaria'))
with check (hub.is_active_user() and hub.current_user_role()::text in ('admin', 'secretaria', 'connect_secretaria'));

create or replace view public.connect_class_weekly_patterns
with (security_invoker = true) as
select id, connect_class_id, day_of_week, start_time, end_time, lessons_count,
       subject, created_at, updated_at, campus_room_id
from connect.class_weekly_patterns;

create or replace view public.connect_lesson_schedules
with (security_invoker = true) as
select id, connect_class_id, connect_teacher_id, connect_class_weekly_pattern_id,
       scheduled_date, start_time, end_time, subject, lessons_count, status,
       notes, created_at, updated_at, campus_room_id
from connect.lesson_schedules;

notify pgrst, 'reload schema';

commit;
