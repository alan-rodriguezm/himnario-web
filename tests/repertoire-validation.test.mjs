import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const types = fs.readFileSync(new URL("../lib/types.ts", import.meta.url), "utf8");
const validation = fs.readFileSync(new URL("../lib/validation.ts", import.meta.url), "utf8");
const migration = fs.readFileSync(new URL("../supabase/migrations/008_repertoire_hymn_labels.sql", import.meta.url), "utf8");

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
