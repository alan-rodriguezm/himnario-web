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

export interface HymnRecord {
  id: string;
  number: number;
  title: string;
  key: string;
  body: string;
  created_at?: string;
}

export interface Repertoire {
  id: string;
  event_name: string;
  event_date: string;
  created_at: string;
  updated_at: string;
  hymns_count?: number;
}

export type ServiceLabel = "santa_cena" | "ofrenda" | "final";

export const SERVICE_LABEL_VALUES: ServiceLabel[] = ["santa_cena", "ofrenda", "final"];

export interface RepertoireItemInput {
  hymn_id: string;
  service_label: ServiceLabel | null;
}

export interface RepertoireHymn {
  id: string;
  repertoire_id: string;
  hymn_id: string | null;
  position: number;
  service_label: ServiceLabel | null;
  created_at?: string;
}

export interface RepertoireItem {
  position: number;
  hymn: HymnRecord | null;
  hymn_id?: string | null;
  service_label: ServiceLabel | null;
}

export interface RepertoireWithHymns extends Repertoire {
  items: RepertoireItem[];
}

export interface SaveRepertoireInput {
  event_name: string;
  event_date: string;
  items: RepertoireItemInput[];
}

export interface HymnUsageRow {
  hymn_id: string;
  number: number;
  title: string;
  usage_count: number;
}

export interface HymnUsageRepertoireRef {
  repertoire_id: string;
  event_name: string;
  event_date: string;
}

export interface HymnUsageDetail {
  hymn_id: string;
  usage_count: number;
  repertoires: HymnUsageRepertoireRef[];
}

export interface HymnUsageSummary {
  rows: HymnUsageRow[];
  missing: {
    usage_count: number;
  };
}

/** Entrada del directorio de usuarios (solo lectura, servidor; FR-019). */
export interface UserDirectoryEntry {
  id: string;
  email: string;
  createdAt: string;
  /** Tiene privilegio de administración de contenido (cualquier fila en admins). */
  isAdmin: boolean;
  /** Tiene privilegio de superadministrador (gestión de usuarios). */
  isSuperAdmin: boolean;
}
