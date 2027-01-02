-- Agrega distinción de rol administrativo (superadmin vs admin de contenido).
-- superadmin: gestiona usuarios + contenido. admin de contenido: solo contenido.
-- La existencia de la fila en public.admins sigue significando "admin de contenido".

alter table public.admins
  add column if not exists is_superadmin boolean not null default false;

comment on column public.admins.is_superadmin is
  'true = superadministrador (gestiona usuarios y contenido); false = administrador de contenido.';

-- Invariante FR-012: no permitir dejar al sistema sin ningún superadministrador.
-- Bloquea degradar o eliminar al último superadmin. Permite la promoción inicial
-- (0 -> 1) porque solo se dispara cuando el registro afectado ERA superadmin.
create or replace function public.ensure_at_least_one_superadmin()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  remaining integer;
begin
  if tg_op = 'DELETE' then
    if old.is_superadmin is true then
      select count(*) into remaining
      from public.admins
      where is_superadmin = true
        and user_id <> old.user_id;
      if remaining = 0 then
        raise exception 'No se puede eliminar el último superadministrador.'
          using errcode = 'P0001';
      end if;
    end if;
    return old;
  end if;

  -- UPDATE
  if old.is_superadmin is true and new.is_superadmin is distinct from true then
    select count(*) into remaining
    from public.admins
    where is_superadmin = true
      and user_id <> old.user_id;
    if remaining = 0 then
      raise exception 'No se puede quitar el rol al último superadministrador.'
        using errcode = 'P0001';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists admins_ensure_at_least_one_superadmin on public.admins;
create trigger admins_ensure_at_least_one_superadmin
  before update or delete on public.admins
  for each row
  execute function public.ensure_at_least_one_superadmin();
