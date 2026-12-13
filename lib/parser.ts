import type { Catalog, Hymn, Part, PositionedChord, Segment } from "./types";

const MIN_HYMN_NUMBER = 1;
const MAX_HYMN_NUMBER = 269;

const DIRECTIVE_RE = /^\{\s*([a-z_]+)\s*(?::\s*(.*?))?\s*\}$/i;
const NUMBER_RE = /\{number:\s*(-?\d+)\s*\}/i;
const TITLE_RE = /\{title:\s*([^}]*)\}/i;
const KEY_RE = /\{key:\s*([^}]*)\}/i;

const CHORD_TOKEN_RE =
  /^([A-G])(#|b)?(maj|min|m|M|dim|aug|sus|add|°)?\d*(sus[24]|add\d+)?(\/[A-G](#|b)?)?$/;

const CHORD_LINE_ONLY_RE = /^[\sA-G#bmM0-9/°a-z]*$/;

interface HymnBlock {
  headerLine: string;
  lines: string[];
}

function isChordToken(token: string): boolean {
  return CHORD_TOKEN_RE.test(token);
}

function positionChords(raw: string): PositionedChord[] {
  const positioned: PositionedChord[] = [];
  const tokenRe = /\S+/g;
  let match: RegExpExecArray | null;
  while ((match = tokenRe.exec(raw)) !== null) {
    positioned.push({ text: match[0], column: match.index });
  }
  return positioned;
}

export function isChordLine(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed) return false;
  if (!CHORD_LINE_ONLY_RE.test(trimmed)) return false;
  const tokens = trimmed.split(/\s+/);
  return tokens.length > 0 && tokens.every(isChordToken);
}

function splitHymnBlocks(choText: string): HymnBlock[] {
  const lines = choText.replace(/\r\n/g, "\n").replace(/\r/g, "\n").split("\n");
  const blocks: HymnBlock[] = [];
  let current: HymnBlock | null = null;

  for (const line of lines) {
    const numberMatch = line.match(NUMBER_RE);
    if (numberMatch) {
      if (current) blocks.push(current);
      current = { headerLine: line, lines: [] };
    } else if (current) {
      current.lines.push(line);
    }
  }
  if (current) blocks.push(current);
  return blocks;
}

function parseBody(bodyLines: string[]): Segment[] {
  const segments: Segment[] = [];
  let part: Part = "verse";

  for (const raw of bodyLines) {
    const trimmed = raw.trim();
    const directive = trimmed.match(DIRECTIVE_RE);

    if (directive) {
      const name = directive[1]?.toLowerCase() ?? "";
      if (name === "start_of_chorus" || name === "chorus") {
        part = "chorus";
        segments.push({ type: "chorus_start", text: "", part });
        continue;
      }
      if (name === "end_of_chorus") {
        segments.push({ type: "chorus_end", text: "", part: "verse" });
        part = "verse";
        continue;
      }
      if (name === "start_of_verse" || name === "verse") {
        part = "verse";
        continue;
      }
      if (name === "end_of_verse") {
        continue;
      }
      continue;
    }

    if (!trimmed) {
      segments.push({ type: "blank", text: "", part });
      continue;
    }

    const isChord = isChordLine(raw);
    const segment: Segment = {
      type: isChord ? "chord" : "lyric",
      text: raw.replace(/\s+$/, ""),
      part,
    };
    if (isChord) {
      segment.chords = positionChords(raw);
    }
    segments.push(segment);
  }

  return segments;
}

function parseBlock(block: HymnBlock): Hymn {
  const header = block.headerLine;
  const bodyText = block.lines.join("\n");

  const numberMatch = header.match(NUMBER_RE);
  const rawNumber = numberMatch?.[1] ? parseInt(numberMatch[1], 10) : null;

  const titleMatch = header.match(TITLE_RE) ?? bodyText.match(TITLE_RE);
  const title = titleMatch?.[1]?.trim() ?? "";

  const keyMatch = header.match(KEY_RE) ?? bodyText.match(KEY_RE);
  const key = keyMatch?.[1]?.trim() ?? "";

  const segments = parseBody(block.lines);

  const lyrics = segments
    .filter((s) => s.type === "lyric")
    .map((s) => s.text)
    .join("\n");

  const chords = segments
    .filter((s) => s.type === "chord")
    .flatMap((s) => s.text.trim().split(/\s+/))
    .filter(Boolean);

  return {
    number: rawNumber,
    title,
    key,
    lyrics,
    chords,
    segments,
    valid: true,
    issues: [],
  };
}

function validateHymn(hymn: Hymn): Hymn {
  const issues: string[] = [];

  if (hymn.number === null || Number.isNaN(hymn.number)) {
    issues.push("Número de himno inválido: " + String(hymn.number ?? "desconocido"));
  } else if (hymn.number < MIN_HYMN_NUMBER || hymn.number > MAX_HYMN_NUMBER) {
    issues.push("Número de himno inválido: " + String(hymn.number));
  }

  if (!hymn.title) issues.push("Título de himno ausente");
  if (!hymn.lyrics && !hymn.segments.some((s) => s.type === "chord")) {
    issues.push("Letra de himno ausente");
  }

  hymn.issues = issues;
  hymn.valid = issues.length === 0;
  return hymn;
}

export function parseCatalog(
  choText: string,
  sourceFile = "chodpro/himnario.cho"
): Catalog {
  const blocks = splitHymnBlocks(choText);
  const hymns = blocks.map((b) => validateHymn(parseBlock(b)));

  const seen = new Map<number, Hymn>();
  const duplicates: number[] = [];
  for (const hymn of hymns) {
    if (hymn.number === null) continue;
    if (seen.has(hymn.number)) {
      duplicates.push(hymn.number);
      hymn.valid = false;
      hymn.issues.push("Número de himno inválido (duplicado): " + String(hymn.number));
    } else {
      seen.set(hymn.number, hymn);
    }
  }

  hymns.sort((a, b) => {
    const an = a.number ?? Number.MAX_SAFE_INTEGER;
    const bn = b.number ?? Number.MAX_SAFE_INTEGER;
    return an - bn;
  });

  return {
    hymns,
    totalHymns: hymns.length,
    sourceFile,
    duplicates,
  };
}

export function extractHymnNumber(choText: string): number | null {
  const match = choText.match(NUMBER_RE);
  return match?.[1] ? parseInt(match[1], 10) : null;
}
