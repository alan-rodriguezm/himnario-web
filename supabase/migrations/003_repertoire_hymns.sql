create table if not exists public.repertoire_hymns (
  id uuid primary key default gen_random_uuid(),
  repertoire_id uuid not null references public.repertoires(id) on delete cascade,
  hymn_id uuid not null references public.hymns(id) on delete restrict,
  position integer not null check (position > 0),
  created_at timestamptz not null default now(),
  unique (repertoire_id, hymn_id),
  unique (repertoire_id, position)
);

create index if not exists repertoire_hymns_repertoire_idx on public.repertoire_hymns (repertoire_id, position);
