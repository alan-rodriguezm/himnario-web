import test from "node:test";
import assert from "node:assert/strict";

const mod = await import("../lib/hymnBody.ts");
const { normalizeHymnBody, composeHymnBody } = mod;

test("keeps song content and preserves chords/markers", () => {
  const input = "A\nEn tus afanes\n E              A\nDios cuidará\n\n{start_of_chorus}\n D  A\nCoro\n{end_of_chorus}";
  assert.equal(normalizeHymnBody(input), input);
});

test("strips metadata directive lines", () => {
  const input = "{number: 1}\n{title: EN TUS AFANES}\n{key: A}\nA\nEn tus afanes";
  assert.equal(normalizeHymnBody(input), "A\nEn tus afanes");
});

test("handles pasted full template with metadata and surrounding blanks", () => {
  const input = "\n{number: 99}\n{title: TITULO}\n{key: G}\n\nG\nLetra [G]acorde\n\n{soc}\nCoro\n{eoc}\n";
  assert.equal(normalizeHymnBody(input), "G\nLetra [G]acorde\n\n{soc}\nCoro\n{eoc}");
});

test("normalizes legacy body that contains only metadata lines to empty", () => {
  assert.equal(normalizeHymnBody("{title: X}\n{key: C}\n"), "");
});

test("empty/whitespace body becomes empty", () => {
  assert.equal(normalizeHymnBody("   \n \n"), "");
});

test("composeHymnBody stores metadata header + song content", () => {
  const out = composeHymnBody({ title: "ALMA MÍA RECUERDA", key: "G", body: "{start_of_chorus}\nG\nCoro\n{end_of_chorus}\n\nVerso" });
  assert.equal(out, "{title: ALMA MÍA RECUERDA}\n{key: G}\n{start_of_chorus}\nG\nCoro\n{end_of_chorus}\n\nVerso");
});

test("composeHymnBody strips pasted metadata then rebuilds header", () => {
  const out = composeHymnBody({ title: "NUEVO", key: "D", body: "{number: 300}\n{title: VIEJO}\n{key: C}\nD\nLinea" });
  assert.equal(out, "{title: NUEVO}\n{key: D}\nD\nLinea");
});
