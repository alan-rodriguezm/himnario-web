import { createClient } from "@/lib/supabase/client";
import type { HymnRecord, Repertoire, RepertoireWithHymns, SaveRepertoireInput } from "@/lib/types";

const supabase = () => createClient();

export async function listHymns(): Promise<HymnRecord[]> {
  const { data, error } = await supabase()
    .from("hymns")
    .select("id, number, title, key, body, created_at")
    .order("number", { ascending: true });
  if (error) throw error;
  return (data ?? []) as HymnRecord[];
}

export async function getHymnByNumber(number: number): Promise<HymnRecord | null> {
  const { data, error } = await supabase()
    .from("hymns")
    .select("id, number, title, key, body, created_at")
    .eq("number", number)
    .maybeSingle();
  if (error) throw error;
  return (data as HymnRecord | null) ?? null;
}

export async function searchHymns(query: string): Promise<HymnRecord[]> {
  const q = query.trim();
  let req = supabase().from("hymns").select("id, number, title, key, body, created_at").order("number", { ascending: true });
  const n = Number(q);
  if (q && Number.isFinite(n)) {
    req = req.or(`number.eq.${n},title.ilike.%${q}%`);
  } else if (q) {
    req = req.ilike("title", `%${q}%`);
  }
  const { data, error } = await req;
  if (error) throw error;
  return (data ?? []) as HymnRecord[];
}

export async function listRepertoires(): Promise<Repertoire[]> {
  const { data, error } = await supabase()
    .from("repertoires")
    .select("id, event_name, event_date, created_at, updated_at")
    .order("event_date", { ascending: false })
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as Repertoire[];
}

export async function getRepertoireWithHymns(id: string): Promise<RepertoireWithHymns | null> {
  const { data, error } = await supabase()
    .from("repertoires")
    .select("id, event_name, event_date, created_at, updated_at, repertoire_hymns(position, hymns(id, number, title, key, body))")
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const row = data as unknown as {
    id: string; event_name: string; event_date: string; created_at: string; updated_at: string;
    repertoire_hymns: Array<{ position: number; hymns: HymnRecord | null }>;
  };
  const items = (row.repertoire_hymns ?? [])
    .filter((r) => r.hymns)
    .sort((a, b) => a.position - b.position)
    .map((r) => ({ position: r.position, hymn: r.hymns as HymnRecord }));
  return { id: row.id, event_name: row.event_name, event_date: row.event_date, created_at: row.created_at, updated_at: row.updated_at, items };
}

export async function createRepertoire(input: SaveRepertoireInput): Promise<string> {
  const { data, error } = await supabase().rpc("create_repertoire", {
    p_event_name: input.event_name,
    p_event_date: input.event_date,
    p_hymn_ids: input.hymn_ids,
  });
  if (error) throw error;
  return data as string;
}

export async function updateRepertoire(id: string, input: SaveRepertoireInput): Promise<void> {
  const { error } = await supabase().rpc("update_repertoire", {
    p_id: id,
    p_event_name: input.event_name,
    p_event_date: input.event_date,
    p_hymn_ids: input.hymn_ids,
  });
  if (error) throw error;
}

export async function deleteRepertoire(id: string): Promise<void> {
  const { error } = await supabase().from("repertoires").delete().eq("id", id);
  if (error) throw error;
}
