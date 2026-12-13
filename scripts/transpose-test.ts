import { strict as assert } from "node:assert";
import { parseCatalog } from "../lib/parser.ts";
import {
  formatToneLabel,
  transposeChord,
  transposeHymn,
  transposeKey,
} from "../lib/transpose.ts";

let failures = 0;

function check(name: string, fn: () => void): void {
  try {
    fn();
    console.log("  \u2713 " + name);
  } catch (error) {
    failures += 1;
    console.error("  \u2717 " + name);
    const message = error instanceof Error ? error.message : String(error);
    console.error("    " + message.split("\n").join("\n    "));
  }
}

const SAMPLE = [
  "{number: 1}",
  "{title: PRUEBA}",
  "{key: A}",
  " E              A",
  "Dios cuidará de ti,",
  "   D      A   A7",
  "Nada te faltará.",
].join("\n");

const NO_KEY = ["{number: 2}", "{title: SIN TONALIDAD}", "A", "Letra"].join("\n");

const catalog = parseCatalog(SAMPLE, "sample.cho");
const hymn = catalog.hymns[0];
assert.ok(hymn, "sample catalog must contain a hymn");
const noKeyCatalog = parseCatalog(NO_KEY, "no-key.cho");
const noKeyHymn = noKeyCatalog.hymns[0];
assert.ok(noKeyHymn, "no-key catalog must contain a hymn");

console.log("Transpose core:");
check("sube un semitono (A -> A#)", () => {
  assert.equal(transposeChord("A", 1).text, "A#");
});
check("baja un semitono (A -> G#)", () => {
  assert.equal(transposeChord("A", -1).text, "G#");
});
check("conserva sufijo menor (F#m -> Gm)", () => {
  assert.equal(transposeChord("F#m", 1).text, "Gm");
});
check("conserva séptima (C#7 -> D7)", () => {
  assert.equal(transposeChord("C#7", 1).text, "D7");
});
check("conserva sus4 (Dsus4 -> D#sus4)", () => {
  assert.equal(transposeChord("Dsus4", 1).text, "D#sus4");
});
check("conserva maj7 (Cmaj7 -> C#maj7)", () => {
  assert.equal(transposeChord("Cmaj7", 1).text, "C#maj7");
});
check("transpone bajo alterno (G/B +2 -> A/C#)", () => {
  assert.equal(transposeChord("G/B", 2).text, "A/C#");
});
check("conserva bemoles del original (Bb +1 -> B)", () => {
  assert.equal(transposeChord("Bb", 1).text, "B");
});
check("conserva bemoles con sufijo (Bbm +2 -> Cm)", () => {
  assert.equal(transposeChord("Bbm", 2).text, "Cm");
});
check("deja tokens no reconocidos intactos", () => {
  const result = transposeChord("N.C.", 3);
  assert.equal(result.text, "N.C.");
  assert.equal(result.transposed, false);
});
check("cicla tras 12 semitonos (A +12 -> A)", () => {
  assert.equal(transposeChord("A", 12).text, "A");
  assert.equal(transposeChord("A", -12).text, "A");
  assert.equal(transposeChord("C#", 12).text, "C#");
});
check("transpone clave mayor (A +2 -> B)", () => {
  assert.equal(transposeKey("A", 2), "B");
});
check("transpone clave menor (Em -1 -> D#m)", () => {
  assert.equal(transposeKey("Em", -1), "D#m");
});
check("conserva sufijo de clave (A2 +2 -> B2)", () => {
  assert.equal(transposeKey("A2", 2), "B2");
});

console.log("Alignment and quality (US2):");
const chordSegment = hymn.segments.find((s) => s.type === "chord");
assert.ok(chordSegment && chordSegment.chords, "chord segment must carry positioned chords");
const originalColumns = chordSegment.chords.map((c) => c.column);

check("no cambia las columnas al transponer", () => {
  const view = transposeHymn(hymn, 1);
  const transposed = view.segments.find((s) => s.type === "chord");
  assert.ok(transposed && transposed.chords, "transposed chord segment must carry chords");
  assert.deepEqual(transposed.chords.map((c) => c.column), originalColumns);
});
check("transpone todos los acordes de la himnía", () => {
  assert.deepEqual(transposeHymn(hymn, 1).chords, ["F", "A#", "D#", "A#", "A#7"]);
});
check("vuelve exacto tras subir y bajar (ida/vuelta)", () => {
  const roundTrip = transposeHymn(transposeHymn(hymn, 4), -4);
  assert.deepEqual(roundTrip.chords, hymn.chords);
});
check("ciclo completo de 12 no altera el cifrado", () => {
  assert.deepEqual(transposeHymn(hymn, 12).chords, hymn.chords);
});

console.log("Initial key and reset (US3):");
check("clave inicial proviene del .cho", () => {
  assert.equal(hymn.key, "A");
  assert.equal(formatToneLabel(hymn.key, 0).text, "A");
});
check("offset 0 restablece el cifrado original", () => {
  assert.deepEqual(transposeHymn(hymn, 0).chords, hymn.chords);
  assert.equal(transposeHymn(hymn, 0).key, "A");
});
check("etiqueta conocida con desplazamiento", () => {
  assert.equal(formatToneLabel("A", 2).text, "B (+2 semitonos)");
  assert.equal(formatToneLabel("Em", -1).text, "D#m (-1 semitonos)");
});
check("himnía sin tonalidad se muestra como desconocida", () => {
  assert.equal(noKeyHymn.key, "");
  assert.equal(formatToneLabel("", 0).text, "Desconocida");
  assert.equal(formatToneLabel("", 2).text, "Desconocida (+2 semitonos)");
});
check("himnía sin tonalidad permite transponer acordes", () => {
  assert.deepEqual(transposeHymn(noKeyHymn, 1).chords, ["A#"]);
});

console.log("");
if (failures > 0) {
  console.error(`${failures} transpose check(s) failed.`);
  process.exit(1);
}
console.log("All transpose checks passed.");
