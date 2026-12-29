create or replace function public.update_repertoire_with_version(
  p_id uuid,
  p_event_name text,
  p_event_date date,
  p_items jsonb,
  p_expected_updated_at timestamptz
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
  v_current_updated_at timestamptz;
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

  select updated_at into v_current_updated_at
  from public.repertoires
  where id = p_id
  for update;

  if not found then
    raise exception 'repertoire not found';
  end if;

  if p_expected_updated_at is not null and v_current_updated_at <> p_expected_updated_at then
    raise exception 'stale_repertoire' using errcode = 'P0001';
  end if;

  update public.repertoires
  set event_name = trim(p_event_name),
      event_date = p_event_date,
      updated_at = now()
  where id = p_id;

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

grant execute on function public.update_repertoire_with_version(uuid, text, date, jsonb, timestamptz) to authenticated;
