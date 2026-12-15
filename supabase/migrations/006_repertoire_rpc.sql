create or replace function public.create_repertoire(
  p_event_name text,
  p_event_date date,
  p_hymn_ids uuid[]
)
returns uuid
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_id uuid;
  v_uid uuid;
begin
  v_uid := auth.uid();
  if v_uid is null or not exists (select 1 from public.admins a where a.user_id = v_uid) then
    raise exception 'not authorized';
  end if;
  if p_event_name is null or length(trim(p_event_name)) = 0 then
    raise exception 'event_name required';
  end if;
  if p_event_date is null then
    raise exception 'event_date required';
  end if;
  if p_hymn_ids is null or coalesce(array_length(p_hymn_ids, 1), 0) < 1 then
    raise exception 'at least one hymn required';
  end if;
  if (select count(*) from (select unnest(p_hymn_ids)) s) <> (select count(*) from (select distinct unnest(p_hymn_ids)) s) then
    raise exception 'duplicate hymns not allowed';
  end if;

  insert into public.repertoires (event_name, event_date)
  values (trim(p_event_name), p_event_date)
  returning id into v_id;

  insert into public.repertoire_hymns (repertoire_id, hymn_id, position)
  select v_id, h_id, ord::int
  from unnest(p_hymn_ids) with ordinality as t(h_id, ord);

  return v_id;
end;
$$;

create or replace function public.update_repertoire(
  p_id uuid,
  p_event_name text,
  p_event_date date,
  p_hymn_ids uuid[]
)
returns void
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_uid uuid;
begin
  v_uid := auth.uid();
  if v_uid is null or not exists (select 1 from public.admins a where a.user_id = v_uid) then
    raise exception 'not authorized';
  end if;
  if p_event_name is null or length(trim(p_event_name)) = 0 then
    raise exception 'event_name required';
  end if;
  if p_event_date is null then
    raise exception 'event_date required';
  end if;
  if p_hymn_ids is null or coalesce(array_length(p_hymn_ids, 1), 0) < 1 then
    raise exception 'at least one hymn required';
  end if;
  if (select count(*) from (select unnest(p_hymn_ids)) s) <> (select count(*) from (select distinct unnest(p_hymn_ids)) s) then
    raise exception 'duplicate hymns not allowed';
  end if;

  update public.repertoires
  set event_name = trim(p_event_name),
      event_date = p_event_date,
      updated_at = now()
  where id = p_id;

  if not found then
    raise exception 'repertoire not found';
  end if;

  delete from public.repertoire_hymns where repertoire_id = p_id;
  insert into public.repertoire_hymns (repertoire_id, hymn_id, position)
  select p_id, h_id, ord::int
  from unnest(p_hymn_ids) with ordinality as t(h_id, ord);
end;
$$;

grant execute on function public.create_repertoire(text, date, uuid[]) to authenticated;
grant execute on function public.update_repertoire(uuid, text, date, uuid[]) to authenticated;
