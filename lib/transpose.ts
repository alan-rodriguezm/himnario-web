import type { Hymn, PositionedChord, Segment } from "./types";

export type AccidentalPreference = "sharp" | "flat";

export interface TransposeResult {
  text: string;
  transposed: boolean;
}

export interface ToneLabel {
  key: string;
  isKnown: boolean;
  offset: number;
  text: string;
}

const SHARP_SCALE = [
  "C",
  "C#",
  "D",
  "D#",
  "E",
  "F",
  "F#",
  "G",
  "G#",
  "A",
  "A#",
  "B",
] as const;

const FLAT_SCALE = [
  "C",
  "Db",
  "D",
  "Eb",
  "E",
  "F",
  "Gb",
  "G",
  "Ab",
  "A",
  "Bb",
  "B",
] as const;

const NOTE_INDEX: Record<string, number | undefined> = {
  C: 0,
  "C#": 1,
  Db: 1,
  D: 2,
  "D#": 3,
  Eb: 3,
  E: 4,
  F: 5,
  "F#": 6,
  Gb: 6,
  G: 7,
  "G#": 8,
  Ab: 8,
  A: 9,
  "A#": 10,
  Bb: 10,
  B: 11,
};

const NOTE_RE = /^([A-G])([#b]?)$/;
const CHORD_RE = /^([A-G])([#b]?)([^/]*)(?:\/([A-G])([#b]?))?$/;
const KEY_RE = /^([A-G])([#b]?)(.*)$/;

function normalizeIndex(index: number): number {
  return ((index % 12) + 12) % 12;
}

function preferenceFor(text: string): AccidentalPreference {
  return text.includes("b") ? "flat" : "sharp";
}

export function transposeNote(
  note: string,
  semitones: number,
  preference: AccidentalPreference
): string {
  const match = NOTE_RE.exec(note);
  if (!match) return note;
  const key = match[1] + (match[2] ?? "");
  const index = NOTE_INDEX[key];
  if (index === undefined) return note;
  const next = normalizeIndex(index + semitones);
  const scale = preference === "flat" ? FLAT_SCALE : SHARP_SCALE;
  return scale[next] ?? note;
}

export function transposeChord(token: string, semitones: number): TransposeResult {
  const match = CHORD_RE.exec(token);
  if (!match) return { text: token, transposed: false };

  const root = match[1] + (match[2] ?? "");
  const quality = match[3] ?? "";
  const bassLetter = match[4];
  const bass = bassLetter ? bassLetter + (match[5] ?? "") : undefined;
  const preference = preferenceFor(token);

  let text = transposeNote(root, semitones, preference) + quality;
  if (bass !== undefined) {
    text += "/" + transposeNote(bass, semitones, preference);
  }
  return { text, transposed: true };
}

export function transposeKey(key: string, semitones: number): string {
  if (!key) return key;
  const match = KEY_RE.exec(key);
  if (!match) return key;
  const root = match[1] + (match[2] ?? "");
  const rest = match[3] ?? "";
  return transposeNote(root, semitones, preferenceFor(key)) + rest;
}

export function transposeHymn(hymn: Hymn, offset: number): Hymn {
  const segments: Segment[] = hymn.segments.map((segment) => {
    if (segment.type !== "chord" || !segment.chords) {
      return { type: segment.type, text: segment.text, part: segment.part };
    }
    const chords: PositionedChord[] = segment.chords.map((chord) => ({
      text: transposeChord(chord.text, offset).text,
      column: chord.column,
    }));
    return {
      type: segment.type,
      text: chords.map((chord) => chord.text).join(" "),
      part: segment.part,
      chords,
    };
  });

  return {
    ...hymn,
    key: offset === 0 ? hymn.key : transposeKey(hymn.key, offset),
    chords: hymn.chords.map((chord) => transposeChord(chord, offset).text),
    segments,
  };
}

export function formatToneLabel(baseKey: string, offset: number): ToneLabel {
  const isKnown = baseKey !== "";
  const key = !isKnown ? "" : offset === 0 ? baseKey : transposeKey(baseKey, offset);
  const signed = offset > 0 ? `+${offset}` : `${offset}`;

  let text: string;
  if (!isKnown) {
    text = offset === 0 ? "Desconocida" : `Desconocida (${signed} semitonos)`;
  } else {
    text = offset === 0 ? baseKey : `${key} (${signed} semitonos)`;
  }

  return { key, isKnown, offset, text };
}
