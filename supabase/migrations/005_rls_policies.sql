alter table public.hymns enable row level security;
alter table public.hymns force row level security;
alter table public.repertoires enable row level security;
alter table public.repertoires force row level security;
alter table public.repertoire_hymns enable row level security;
alter table public.repertoire_hymns force row level security;
alter table public.admins enable row level security;
alter table public.admins force row level security;

-- hymns: public read, admin write (FR-018)
drop policy if exists "hymns_select_public" on public.hymns;
create policy "hymns_select_public" on public.hymns
  for select to anon, authenticated using (true);

drop policy if exists "hymns_insert_admin" on public.hymns;
create policy "hymns_insert_admin" on public.hymns
  for insert to authenticated
  with check (exists (select 1 from public.admins a where a.user_id = auth.uid()));

drop policy if exists "hymns_update_admin" on public.hymns;
create policy "hymns_update_admin" on public.hymns
  for update to authenticated
  using (exists (select 1 from public.admins a where a.user_id = auth.uid()))
  with check (exists (select 1 from public.admins a where a.user_id = auth.uid()));

drop policy if exists "hymns_delete_admin" on public.hymns;
create policy "hymns_delete_admin" on public.hymns
  for delete to authenticated
  using (exists (select 1 from public.admins a where a.user_id = auth.uid()));

-- repertoires: public read, admin mutations (FR-014/FR-015)
drop policy if exists "repertoires_select_public" on public.repertoires;
create policy "repertoires_select_public" on public.repertoires
  for select to anon, authenticated using (true);

drop policy if exists "repertoires_insert_admin" on public.repertoires;
create policy "repertoires_insert_admin" on public.repertoires
  for insert to authenticated
  with check (exists (select 1 from public.admins a where a.user_id = auth.uid()));

drop policy if exists "repertoires_update_admin" on public.repertoires;
create policy "repertoires_update_admin" on public.repertoires
  for update to authenticated
  using (exists (select 1 from public.admins a where a.user_id = auth.uid()))
  with check (exists (select 1 from public.admins a where a.user_id = auth.uid()));

drop policy if exists "repertoires_delete_admin" on public.repertoires;
create policy "repertoires_delete_admin" on public.repertoires
  for delete to authenticated
  using (exists (select 1 from public.admins a where a.user_id = auth.uid()));

-- repertoire_hymns: public read, admin mutations
drop policy if exists "repertoire_hymns_select_public" on public.repertoire_hymns;
create policy "repertoire_hymns_select_public" on public.repertoire_hymns
  for select to anon, authenticated using (true);

drop policy if exists "repertoire_hymns_insert_admin" on public.repertoire_hymns;
create policy "repertoire_hymns_insert_admin" on public.repertoire_hymns
  for insert to authenticated
  with check (exists (select 1 from public.admins a where a.user_id = auth.uid()));

drop policy if exists "repertoire_hymns_update_admin" on public.repertoire_hymns;
create policy "repertoire_hymns_update_admin" on public.repertoire_hymns
  for update to authenticated
  using (exists (select 1 from public.admins a where a.user_id = auth.uid()))
  with check (exists (select 1 from public.admins a where a.user_id = auth.uid()));

drop policy if exists "repertoire_hymns_delete_admin" on public.repertoire_hymns;
create policy "repertoire_hymns_delete_admin" on public.repertoire_hymns
  for delete to authenticated
  using (exists (select 1 from public.admins a where a.user_id = auth.uid()));

-- admins: no public policies; admin can read own row (for UI check); provisioning via SQL/dashboard/service role
drop policy if exists "admins_select_self_admin" on public.admins;
create policy "admins_select_self_admin" on public.admins
  for select to authenticated
  using (user_id = auth.uid());
