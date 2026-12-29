import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { UserFacingError, safeErrorMessage } from "../lib/errors.ts";

const form = fs.readFileSync(new URL("../components/repertoire/RepertoireForm.tsx", import.meta.url), "utf8");
const detail = fs.readFileSync(new URL("../app/repertorios/detalle/RepertorioDetailClient.tsx", import.meta.url), "utf8");
const queries = fs.readFileSync(new URL("../lib/supabase/queries.ts", import.meta.url), "utf8");
const rateLimit = fs.readFileSync(new URL("../lib/rate-limit.ts", import.meta.url), "utf8");

test("safeErrorMessage conserva solo mensajes UserFacingError", () => {
  assert.equal(safeErrorMessage(new UserFacingError("Agrega al menos un himno."), "fallback"), "Agrega al menos un himno.");
  assert.equal(safeErrorMessage(new Error("new row violates row-level security policy"), "fallback"), "fallback");
  assert.equal(safeErrorMessage("string crudo", "fallback"), "fallback");
  assert.equal(safeErrorMessage(null, "fallback"), "fallback");
});

test("las vistas de repertorio no muestran errores crudos al usuario", () => {
  for (const source of [form, detail]) {
    assert.doesNotMatch(source, /setError\(\s*e(rro)?r?\s*(instanceof Error \? \w+\.message : String\(\w+\))/, "no debe setear err.message crudo");
  }
  assert.match(form, /safeErrorMessage/);
  assert.match(detail, /console\.error/);
});

test("queries usa UserFacingError para todas las validaciones", () => {
  assert.match(queries, /import \{ UserFacingError \} from "@\/lib\/errors"/);
  assert.equal(queries.match(/throw new UserFacingError\(validation\)/g)?.length, 4);
  assert.doesNotMatch(queries, /throw new Error\(validation\)/);
});

test("rate limiting documenta la limitación por instancia y depura buckets", () => {
  assert.match(rateLimit, /LIMITACIÓN DOCUMENTADA/);
  assert.match(rateLimit, /pruneExpired/);
  assert.match(rateLimit, /PRUNE_THRESHOLD/);
});
