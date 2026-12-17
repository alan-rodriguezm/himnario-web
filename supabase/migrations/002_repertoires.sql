create table if not exists public.repertoires (
  id uuid primary key default gen_random_uuid(),
  event_name text not null check (length(trim(event_name)) > 0),
  event_date date not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists repertoires_event_date_idx on public.repertoires (event_date desc, created_at desc);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists repertoires_set_updated_at on public.repertoires;
create trigger repertoires_set_updated_at
before update on public.repertoires
for each row execute function public.set_updated_at();
