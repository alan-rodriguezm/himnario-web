import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const types = fs.readFileSync(new URL("../lib/types.ts", import.meta.url), "utf8");
const listRoute = fs.readFileSync(new URL("../app/api/admin/users/route.ts", import.meta.url), "utf8");
const grantRoute = fs.readFileSync(new URL("../app/api/admin/users/[userId]/grant/route.ts", import.meta.url), "utf8");
const adminClient = fs.readFileSync(new URL("../lib/supabase/admin.ts", import.meta.url), "utf8");
const adminAuth = fs.readFileSync(new URL("../lib/admin-auth.ts", import.meta.url), "utf8");
const rateLimit = fs.readFileSync(new URL("../lib/rate-limit.ts", import.meta.url), "utf8");
const grantsMigration = fs.readFileSync(new URL("../supabase/migrations/010_service_role_grants.sql", import.meta.url), "utf8");
const superadminMigration = fs.readFileSync(new URL("../supabase/migrations/011_superadmin_role.sql", import.meta.url), "utf8");
const nav = fs.readFileSync(new URL("../components/Navigation.tsx", import.meta.url), "utf8");
const usersPage = fs.readFileSync(new URL("../app/usuarios/page.tsx", import.meta.url), "utf8");

const FORBIDDEN_FIELDS = ["user_metadata", "app_metadata", "password", "phone", "last_sign_in_at"];

function interfaceBlock(source, name) {
  const match = source.match(new RegExp(`export interface ${name} \\{([\\s\\S]*?)\\n\\}`));
  assert.ok(match, `interfaz ${name} no encontrada`);
  return match[1];
}

function consoleStatements(source) {
  return source.match(/console\.\w+\([\s\S]*?\);/g) ?? [];
}

test("UserDirectoryEntry expone solo id, email, createdAt, isAdmin e isSuperAdmin", () => {
  const block = interfaceBlock(types, "UserDirectoryEntry");
  const fields = [...block.matchAll(/^\s*(\w+)\??:/gm)].map((m) => m[1]);
  assert.deepEqual(fields.sort(), ["createdAt", "email", "id", "isAdmin", "isSuperAdmin"]);
  for (const field of FORBIDDEN_FIELDS) {
    assert.ok(!block.includes(field), `UserDirectoryEntry no debe incluir ${field}`);
  }
});

test("rutas de gestión de usuarios exigen sesión y superadmin en el servidor", () => {
  for (const route of [listRoute, grantRoute]) {
    assert.match(route, /authenticateSuperAdminSession/);
    assert.doesNotMatch(route, /authenticateAdminSession\(\)/);
    assert.match(route, /checkRateLimit/);
    assert.match(route, /createAdminClient/);
  }
  assert.match(adminAuth, /from\("admins"\)/);
  assert.match(adminAuth, /auth\.getUser\(\)/);
  assert.match(adminAuth, /is_superadmin/);
  assert.match(adminAuth, /export async function authenticateSuperAdminSession/);
  assert.match(adminAuth, /export async function authenticateAdminSession/);
});

test("GET /api/admin/users devuelve solo campos permitidos y pagina", () => {
  assert.match(listRoute, /export async function GET/);
  for (const field of FORBIDDEN_FIELDS) {
    assert.ok(!listRoute.includes(field), `la lista no debe referencia ${field}`);
  }
  assert.match(listRoute, /UserDirectoryEntry/);
  assert.match(listRoute, /isAdmin/);
  assert.match(listRoute, /isSuperAdmin/);
  assert.match(listRoute, /nextCursor/);
  assert.match(listRoute, /limit/);
});

test("POST grant valida UUID, es idempotente y otorga solo admin de contenido (no superadmin)", () => {
  assert.match(grantRoute, /export async function POST/);
  assert.match(grantRoute, /uuid/i);
  assert.match(grantRoute, /on conflict|ignoreDuplicates|upsert/);
  assert.match(grantRoute, /alreadyAdmin/);
  assert.match(grantRoute, /isAdmin: true/);
  assert.match(grantRoute, /isSuperAdmin: false/);
  assert.match(grantRoute, /is_superadmin: false/);
  for (const field of FORBIDDEN_FIELDS) {
    assert.ok(!grantRoute.includes(field), `grant no debe referencia ${field}`);
  }
});

test("los logs de administración registran solo event, actorId, targetId y status", () => {
  for (const route of [listRoute, grantRoute]) {
    const statements = consoleStatements(route);
    for (const statement of statements) {
      assert.ok(!statement.includes("email"), "los logs no deben incluir email");
      assert.ok(!statement.includes("token"), "los logs no deben incluir tokens");
    }
    if (statements.length > 0) {
      const joined = statements.join("\n");
      assert.match(joined, /event/);
      assert.match(joined, /actorId/);
      assert.match(joined, /targetId/);
      assert.match(joined, /status/);
    }
  }
});

test("el cliente service_role es exclusivo de servidor", () => {
  assert.match(adminClient, /typeof window !== "undefined"/);
  assert.match(adminClient, /throw new Error/);
  assert.match(adminClient, /SUPABASE_SERVICE_ROLE_KEY/);
  assert.match(rateLimit, /60_000/);
  assert.match(rateLimit, /429/);
});

test("migración 010 otorga DML a service_role y fija default privileges", () => {
  assert.match(grantsMigration, /grant all privileges on all tables in schema public to service_role/);
  assert.match(grantsMigration, /alter default privileges in schema public grant all privileges on tables to service_role/);
});

test("migración 011 agrega is_superadmin y protege al último superadmin", () => {
  assert.match(superadminMigration, /add column if not exists is_superadmin boolean not null default false/i);
  assert.match(superadminMigration, /ensure_at_least_one_superadmin/);
  assert.match(superadminMigration, /último superadministrador/);
});

test("UI de usuarios/nav restringida a superadmin (no a cualquier admin)", () => {
  assert.match(nav, /isSuperAdmin/);
  assert.doesNotMatch(nav, /isAdmin\b/);
  assert.match(usersPage, /isSuperAdmin/);
  assert.doesNotMatch(usersPage, /isAdmin\b/);
  assert.match(usersPage, /superadministrador/);
});
