import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { parseCatalog } from "../lib/parser.ts";

const here = dirname(fileURLToPath(import.meta.url));
const choPath = join(here, "..", "public", "chodpro", "himnario.cho");

let failures = 0;
function assert(condition: boolean, message: string): void {
  if (condition) {
    console.log("  \u2713 " + message);
  } else {
    failures += 1;
    console.error("  \u2717 " + message);
  }
}

const text = readFileSync(choPath, "utf8");
const catalog = parseCatalog(text, "chodpro/himnario.cho");

console.log("Catalog parsed:");
console.log("  totalHymns:", catalog.totalHymns);
console.log("  duplicates:", catalog.duplicates);

assert(catalog.totalHymns === 269, "Catalog has exactly 269 hymns");
assert(catalog.hymns.length === 269, "Hymn array length is 269");

const numbers = catalog.hymns.map((h) => h.number);
const uniqueNumbers = new Set(numbers);
assert(uniqueNumbers.size === 269, "All hymn numbers are unique");
assert(
  numbers.every((n) => typeof n === "number" && n >= 1 && n <= 269),
  "All hymn numbers are within 1-269"
);
assert(
  numbers[0] === 1 && numbers[numbers.length - 1] === 269,
  "First hymn is 1 and last hymn is 269 (ordered by number)"
);

const first = catalog.hymns.find((h) => h.number === 1);
assert(!!first && first.title.length > 0, "Hymn 1 has a title");
assert(!!first && first.lyrics.length > 0, "Hymn 1 has lyrics");
assert(!!first && first.chords.length > 0, "Hymn 1 has chords");

const last = catalog.hymns.find((h) => h.number === 269);
assert(!!last && last.title.length > 0, "Hymn 269 has a title");

const withIssue = catalog.hymns.filter((h) => !h.valid);
assert(withIssue.length === 0, "No invalid hymns detected in the source file");

const missingTitle = catalog.hymns.filter((h) => !h.title).length;
assert(missingTitle === 0, "Every hymn has a non-empty title");

const chordSegments = catalog.hymns.flatMap((h) =>
  h.segments.filter((s) => s.type === "chord")
);
assert(chordSegments.length > 0, "Catalog has chord segments");
assert(
  chordSegments.every((s) => Array.isArray(s.chords) && s.chords.length > 0),
  "Every chord segment carries positioned chords"
);
assert(
  chordSegments.every((s) =>
    (s.chords ?? []).every((c) => Number.isInteger(c.column) && c.column >= 0)
  ),
  "Positioned chords have non-negative integer columns"
);
assert(
  chordSegments.every((s) =>
    (s.chords ?? []).every(
      (c) => s.text.slice(c.column, c.column + c.text.length) === c.text
    )
  ),
  "Positioned chord text matches its column in the source line"
);

console.log("");
if (failures > 0) {
  console.error(failures + " check(s) failed.");
  process.exit(1);
}
console.log("All smoke checks passed.");
