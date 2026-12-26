const META_LINE_RE = /^\s*\{(?:number|title|key)\s*:[^}]*\}\s*$/i;

export function normalizeHymnBody(body: string): string {
  const lines = body.replace(/\r\n/g, "\n").replace(/\r/g, "\n").split("\n");
  const kept = lines.filter((line) => !META_LINE_RE.test(line));
  let start = 0;
  let end = kept.length;
  while (start < end && kept[start].trim() === "") start++;
  while (end > start && kept[end - 1].trim() === "") end--;
  return kept.slice(start, end).join("\n");
}

export function composeHymnBody(input: { title: string; key: string; body: string }): string {
  const title = input.title.trim();
  const key = (input.key ?? "").trim();
  const song = normalizeHymnBody(input.body ?? "");
  const header = [`{title: ${title}}`, `{key: ${key}}`];
  return song ? `${header.join("\n")}\n${song}` : header.join("\n");
}
