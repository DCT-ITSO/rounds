begin;

create or replace function public.ensure_rounds_for_date(p_date date)
returns setof public.rounds
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_inserted integer;
begin
  if not public.is_active_user() then
    raise exception 'An active Rounds account is required.' using errcode = '42501';
  end if;

  if p_date is distinct from (pg_catalog.now() at time zone 'Asia/Manila')::date then
    raise exception 'Rounds can only be generated for today.' using errcode = '22023';
  end if;

  perform pg_catalog.pg_advisory_xact_lock(736219, p_date - date '2000-01-01');

  with ordered_schedules as (
    select
      s.*,
      lag(s.instructor_name) over (
        partition by s.room_id
        order by s.start_time, s.id
      ) as previous_instructor
    from public.schedules as s
    join public.rooms as room on room.id = s.room_id
    join public.buildings as building on building.id = room.building_id
    where s.is_active and not s.is_archived
      and room.is_active and not room.is_archived
      and building.is_active and not building.is_archived
      and p_date >= s.effective_start
      and (s.effective_end is null or p_date <= s.effective_end)
      and extract(dow from p_date)::smallint = any(s.days_of_week)
  ),
  handoffs as (
    select *
    from ordered_schedules
    where previous_instructor is null
       or previous_instructor is distinct from instructor_name
  ),
  expected as materialized (
    select h.*
    from handoffs as h
    where not exists (
      select 1 from public.rounds as done
      where done.scheduled_date = p_date and done.status = 'completed'
        -- Planner and workbook replacements assign new schedule IDs to unchanged handoffs.
        and done.room_id = h.room_id
        and done.scheduled_start = h.start_time and done.scheduled_end = h.end_time
        and done.instructor_snapshot = h.instructor_name
    )
  ),
  cancelled as (
    update public.rounds as old
    set status = 'cancelled', claimed_by = null, claimed_at = null
    where old.scheduled_date = p_date and old.status in ('pending', 'in_progress')
      and not exists (
        select 1 from expected as e where e.id = old.schedule_id and e.revision = old.schedule_revision
      )
  )
  insert into public.rounds (
    schedule_id, schedule_revision, scheduled_date, room_id,
    building_name_snapshot, building_code_snapshot,
    room_number_snapshot, room_name_snapshot, room_floor_snapshot,
    instructor_snapshot, course_snapshot, section_snapshot,
    scheduled_start, scheduled_end
  )
  select
    h.id, h.revision, p_date, r.id,
    b.name, b.code, r.room_number, r.name, r.floor,
    h.instructor_name, h.course_name, h.section,
    h.start_time, h.end_time
  from expected as h
  join public.rooms as r on r.id = h.room_id and r.is_active = true
  join public.buildings as b on b.id = r.building_id and b.is_active = true
  on conflict (schedule_id, schedule_revision, scheduled_date) do update
  set status = 'pending', claimed_by = null, claimed_at = null,
      building_name_snapshot = excluded.building_name_snapshot,
      building_code_snapshot = excluded.building_code_snapshot,
      room_number_snapshot = excluded.room_number_snapshot,
      room_name_snapshot = excluded.room_name_snapshot,
      room_floor_snapshot = excluded.room_floor_snapshot
  where rounds.status = 'cancelled';

  get diagnostics v_inserted = row_count;
  if v_inserted > 0 then
    insert into public.activity_log (actor_id, action, entity_type, details)
    values (
      auth.uid(),
      'rounds_generated',
      'round',
      jsonb_build_object('date', p_date, 'count', v_inserted)
    );
  end if;

  return query
  select r.*
  from public.rounds as r
  where r.scheduled_date = p_date and r.status <> 'cancelled'
  order by r.scheduled_start, r.building_name_snapshot, r.room_number_snapshot;
end;
$$;

commit;
