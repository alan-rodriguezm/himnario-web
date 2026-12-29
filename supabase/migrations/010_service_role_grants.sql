-- Otorga privilegios DML completos a service_role sobre las tablas del schema public.
-- Faltaban en tablas creadas sin default privileges hacia service_role (p. ej. admins),
-- lo que rompía las operaciones server-only de los Route Handlers de gestión de
-- usuarios (GET /api/admin/users usaba service_role para leer admins).
-- service_role tiene BYPASSRLS, por lo que las políticas RLS no lo limitan.

grant all privileges on all tables in schema public to service_role;
grant all privileges on all sequences in schema public to service_role;

-- Evita que futuras migraciones vuelvan a crear tablas sin estos privilegios.
alter default privileges in schema public grant all privileges on tables to service_role;
alter default privileges in schema public grant all privileges on sequences to service_role;
alter default privileges in schema public grant all privileges on functions to service_role;
