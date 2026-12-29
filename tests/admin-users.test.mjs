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

const FORBIDDEN_FIELDS = ["user_metadata", "app_metadata", "password", "phone", "last_sign_in_at"];

function interfaceBlock(source, name) {
  const match = source.match(new RegExp(`export interface ${name} \\{([\\s\\S]*?)\\n\\}`));
  assert.ok(match, `interfaz ${name} no encontrada`);
  return match[1];
}

function consoleStatements(source) {
  return source.match(/console\.\w+\([\s\S]*?\);/g) ?? [];
}

test("UserDirectoryEntry expone solo id, email, createdAt e isAdmin", () => {
  const block = interfaceBlock(types, "UserDirectoryEntry");
  const fields = [...block.matchAll(/^\s*(\w+)\??:/gm)].map((m) => m[1]);
  assert.deepEqual(fields.sort(), ["createdAt", "email", "id", "isAdmin"]);
  for (const field of FORBIDDEN_FIELDS) {
    assert.ok(!block.includes(field), `UserDirectoryEntry no debe incluir ${field}`);
  }
});

test("rutas de administración exigen sesión y privilegios en el servidor", () => {
  for (const route of [listRoute, grantRoute]) {
    assert.match(route, /requireAdminSession|authenticateAdminSession/);
    assert.match(route, /checkRateLimit/);
    assert.match(route, /createAdminClient/);
  }
  assert.match(adminAuth, /from\("admins"\)/);
  assert.match(adminAuth, /auth\.getUser\(\)/);
});

test("GET /api/admin/users devuelve solo campos permitidos y pagina", () => {
  assert.match(listRoute, /export async function GET/);
  for (const field of FORBIDDEN_FIELDS) {
    assert.ok(!listRoute.includes(field), `la lista no debe referencia ${field}`);
  }
  assert.match(listRoute, /UserDirectoryEntry/);
  assert.match(listRoute, /isAdmin/);
  assert.match(listRoute, /nextCursor/);
  assert.match(listRoute, /limit/);
});

test("POST grant valida UUID, es idempotente y no duplica privilegios", () => {
  assert.match(grantRoute, /export async function POST/);
  assert.match(grantRoute, /uuid/i);
  assert.match(grantRoute, /on conflict|ignoreDuplicates|upsert/);
  assert.match(grantRoute, /alreadyAdmin/);
  assert.match(grantRoute, /isAdmin: true/);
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
