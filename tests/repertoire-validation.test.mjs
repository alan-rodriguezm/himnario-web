import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const types = fs.readFileSync(new URL("../lib/types.ts", import.meta.url), "utf8");
const validation = fs.readFileSync(new URL("../lib/validation.ts", import.meta.url), "utf8");
const migration = fs.readFileSync(new URL("../supabase/migrations/008_repertoire_hymn_labels.sql", import.meta.url), "utf8");
const queries = fs.readFileSync(new URL("../lib/supabase/queries.ts", import.meta.url), "utf8");
const lockMigration = fs.readFileSync(new URL("../supabase/migrations/009_repertoire_optimistic_lock.sql", import.meta.url), "utf8");
const form = fs.readFileSync(new URL("../components/repertoire/RepertoireForm.tsx", import.meta.url), "utf8");

test("service label type/values are defined", () => {
  assert.match(types, /export type ServiceLabel = "santa_cena" \| "ofrenda" \| "final"/);
  assert.match(types, /service_label: ServiceLabel \| null/);
});

test("repertoire validation checks labels and duplicates", () => {
  assert.match(validation, /isServiceLabel/);
  assert.match(validation, /No se permiten himnos duplicados/);
  assert.match(validation, /Etiqueta de himno inválida/);
});

test("migration constrains allowed labels and updates RPC signature", () => {
  assert.match(migration, /service_label_check/);
  assert.match(migration, /'santa_cena', 'ofrenda', 'final'/);
  assert.match(migration, /create_repertoire\([\s\S]*p_items jsonb/);
  assert.match(migration, /update_repertoire\([\s\S]*p_items jsonb/);
});

test("optimistic lock migration defines update_repertoire_with_version with stale_repertoire", () => {
  assert.match(lockMigration, /create or replace function public\.update_repertoire_with_version\(/);
  assert.match(lockMigration, /p_expected_updated_at timestamptz/);
  assert.match(lockMigration, /security invoker/i);
  assert.match(lockMigration, /raise exception 'stale_repertoire' using errcode = 'P0001'/);
  assert.match(lockMigration, /grant execute on function public\.update_repertoire_with_version\(uuid, text, date, jsonb, timestamptz\) to authenticated/);
});

test("updateRepertoire forwards expectedUpdatedAt to the versioned RPC", () => {
  assert.match(queries, /export async function updateRepertoire\(\s*id: string,\s*input: SaveRepertoireInput,\s*expectedUpdatedAt\?: string,\s*\)/);
  assert.match(queries, /rpc\("update_repertoire_with_version"/);
  assert.match(queries, /p_expected_updated_at: expectedUpdatedAt/);
  assert.match(queries, /rpc\("update_repertoire"/);
});

test("form detects stale_repertoire and offers reload without overwriting", () => {
  assert.match(form, /stale_repertoire/);
  assert.match(form, /P0001/);
  assert.match(form, /Recargar versión reciente/);
  assert.match(form, /onSubmit\(input, initial\?\.updatedAt\)/);
});
