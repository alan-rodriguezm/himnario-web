export type SegmentType =
  | "chord"
  | "lyric"
  | "blank"
  | "chorus_start"
  | "chorus_end";

export type Part = "verse" | "chorus";

export interface PositionedChord {
  text: string;
  column: number;
}

export interface Segment {
  type: SegmentType;
  text: string;
  part: Part;
  chords?: PositionedChord[];
}

export interface Hymn {
  number: number | null;
  title: string;
  key: string;
  lyrics: string;
  chords: string[];
  segments: Segment[];
  valid: boolean;
  issues: string[];
}

export interface Catalog {
  hymns: Hymn[];
  totalHymns: number;
  sourceFile: string;
  duplicates: number[];
}
