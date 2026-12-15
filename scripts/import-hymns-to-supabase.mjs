import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL/SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY");
  process.exit(1);
}

const supabase = createClient(url, key);

const cho = readFileSync(new URL("../public/chodpro/himnario.cho", import.meta.url), "utf8");
const lines = cho.replace(/\r\n/g, "\n").replace(/\r/g, "\n").split("\n");

const blocks = [];
let current = null;
for (const line of lines) {
  const m = line.match(/\{number:\s*(-?\d+)\s*\}/i);
  if (m) {
    if (current) blocks.push(current);
    current = { header: line, lines: [] };
  } else if (current) {
    current.lines.push(line);
  }
}
if (current) blocks.push(current);

function get(re, text) {
  const m = text.match(re);
  return m?.[1]?.trim() ?? "";
}

const hymns = blocks.map((b) => {
  const body = b.lines.join("\n");
  const number = parseInt(get(/\{number:\s*(-?\d+)\s*\}/i, b.header), 10);
  const title = get(/\{title:\s*([^}]*)\}/i, b.header) || get(/\{title:\s*([^}]*)\}/i, body);
  const key = get(/\{key:\s*([^}]*)\}/i, b.header) || get(/\{key:\s*([^}]*)\}/i, body);
  const bodyText = b.lines.join("\n").trim();
  return { number, title, key, body: bodyText };
}).filter((h) => Number.isFinite(h.number));

console.log(`Parsed ${hymns.length} hymns. Upserting...`);
for (let i = 0; i < hymns.length; i += 100) {
  const chunk = hymns.slice(i, i + 100);
  const { error } = await supabase.from("hymns").upsert(chunk, { onConflict: "number" });
  if (error) {
    console.error("Upsert error:", error.message);
    process.exit(1);
  }
  console.log(`  upserted ${Math.min(i + 100, hymns.length)}/${hymns.length}`);
}

const { count, error } = await supabase.from("hymns").select("*", { count: "exact", head: true });
if (error) {
  console.error("Count error:", error.message);
  process.exit(1);
}
console.log(`Done. hymns count = ${count}`);
