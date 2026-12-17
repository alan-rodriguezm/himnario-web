alter table public.repertoire_hymns
  add column if not exists service_label text;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'repertoire_hymns_service_label_check'
      and conrelid = 'public.repertoire_hymns'::regclass
  ) then
    alter table public.repertoire_hymns
      add constraint repertoire_hymns_service_label_check
      check (service_label is null or service_label in ('santa_cena', 'ofrenda', 'final'));
  end if;
end $$;

drop function if exists public.create_repertoire(text, date, uuid[]);
drop function if exists public.update_repertoire(uuid, text, date, uuid[]);

create or replace function public.create_repertoire(
  p_event_name text,
  p_event_date date,
  p_items jsonb
)
returns uuid
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_id uuid;
  v_uid uuid;
  v_item jsonb;
  v_hymn_id uuid;
  v_label text;
  v_position int := 0;
  v_seen uuid[] := '{}';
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
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) < 1 then
    raise exception 'at least one hymn required';
  end if;

  insert into public.repertoires (event_name, event_date)
  values (trim(p_event_name), p_event_date)
  returning id into v_id;

  for v_item in select value from jsonb_array_elements(p_items)
  loop
    v_position := v_position + 1;
    if jsonb_typeof(v_item) <> 'object' then
      raise exception 'invalid item';
    end if;
    begin
      v_hymn_id := (v_item ->> 'hymn_id')::uuid;
    exception when others then
      raise exception 'invalid hymn_id';
    end;
    if v_hymn_id is null then
      raise exception 'invalid hymn_id';
    end if;
    if v_hymn_id = any(v_seen) then
      raise exception 'duplicate hymns not allowed';
    end if;
    v_seen := array_append(v_seen, v_hymn_id);

    v_label := nullif(trim(v_item ->> 'service_label'), '');
    if v_label is not null and v_label not in ('santa_cena', 'ofrenda', 'final') then
      raise exception 'invalid service_label';
    end if;

    insert into public.repertoire_hymns (repertoire_id, hymn_id, position, service_label)
    values (v_id, v_hymn_id, v_position, v_label);
  end loop;

  return v_id;
end;
$$;

create or replace function public.update_repertoire(
  p_id uuid,
  p_event_name text,
  p_event_date date,
  p_items jsonb
)
returns void
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_uid uuid;
  v_item jsonb;
  v_hymn_id uuid;
  v_label text;
  v_position int := 0;
  v_seen uuid[] := '{}';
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
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) < 1 then
    raise exception 'at least one hymn required';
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

  for v_item in select value from jsonb_array_elements(p_items)
  loop
    v_position := v_position + 1;
    if jsonb_typeof(v_item) <> 'object' then
      raise exception 'invalid item';
    end if;
    begin
      v_hymn_id := (v_item ->> 'hymn_id')::uuid;
    exception when others then
      raise exception 'invalid hymn_id';
    end;
    if v_hymn_id is null then
      raise exception 'invalid hymn_id';
    end if;
    if v_hymn_id = any(v_seen) then
      raise exception 'duplicate hymns not allowed';
    end if;
    v_seen := array_append(v_seen, v_hymn_id);

    v_label := nullif(trim(v_item ->> 'service_label'), '');
    if v_label is not null and v_label not in ('santa_cena', 'ofrenda', 'final') then
      raise exception 'invalid service_label';
    end if;

    insert into public.repertoire_hymns (repertoire_id, hymn_id, position, service_label)
    values (p_id, v_hymn_id, v_position, v_label);
  end loop;
end;
$$;

grant execute on function public.create_repertoire(text, date, jsonb) to authenticated;
grant execute on function public.update_repertoire(uuid, text, date, jsonb) to authenticated;
