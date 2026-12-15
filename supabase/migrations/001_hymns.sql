create table if not exists public.hymns (
  id uuid primary key default gen_random_uuid(),
  number integer not null unique,
  title text not null,
  key text not null default '',
  body text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists hymns_number_idx on public.hymns (number);
