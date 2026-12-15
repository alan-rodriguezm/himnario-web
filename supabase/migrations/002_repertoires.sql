create table if not exists public.repertoires (
  id uuid primary key default gen_random_uuid(),
  event_name text not null check (length(trim(event_name)) > 0),
  event_date date not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists repertoires_event_date_idx on public.repertoires (event_date desc, created_at desc);
