import { createClient } from "@/lib/supabase/client";
import type { HymnRecord, Repertoire, RepertoireWithHymns, SaveRepertoireInput, ServiceLabel } from "@/lib/types";
import { validateHymnInput, validateRepertoireInput } from "@/lib/validation";
import { composeHymnBody, normalizeHymnBody } from "@/lib/hymnBody";

const supabase = () => createClient();

function hasSupabaseEnv(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
}

export function isSupabaseConfigured(): boolean {
  return hasSupabaseEnv();
}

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

export async function createHymn(input: { number: number; title: string; key: string; body: string }): Promise<HymnRecord> {
  const title = input.title.trim();
  const key = input.key ?? "";
  const songBody = normalizeHymnBody(input.body ?? "");
  const validation = validateHymnInput({ ...input, title, body: songBody });
  if (validation) throw new Error(validation);
  const payload = { number: input.number, title, key, body: composeHymnBody({ title, key, body: songBody }) };
  const { data, error } = await supabase()
    .from("hymns")
    .insert(payload)
    .select("id, number, title, key, body, created_at")
    .single();
  if (error) throw error;
  return data as HymnRecord;
}

export async function updateHymn(id: string, input: { number: number; title: string; key: string; body: string }): Promise<HymnRecord> {
  const title = input.title.trim();
  const key = input.key ?? "";
  const songBody = normalizeHymnBody(input.body ?? "");
  const validation = validateHymnInput({ ...input, title, body: songBody });
  if (validation) throw new Error(validation);
  const payload = { number: input.number, title, key, body: composeHymnBody({ title, key, body: songBody }) };
  const { data, error } = await supabase()
    .from("hymns")
    .update(payload)
    .eq("id", id)
    .select("id, number, title, key, body, created_at")
    .single();
  if (error) throw error;
  return data as HymnRecord;
}

export async function deleteHymn(id: string): Promise<void> {
  const { error } = await supabase().from("hymns").delete().eq("id", id);
  if (error) throw error;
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
    .select("id, event_name, event_date, created_at, updated_at, repertoire_hymns(position, hymn_id, service_label, hymns(id, number, title, key, body))")
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const row = data as unknown as {
    id: string; event_name: string; event_date: string; created_at: string; updated_at: string;
    repertoire_hymns: Array<{ position: number; hymn_id: string | null; service_label: ServiceLabel | null; hymns: HymnRecord | null }>;
  };
  const items = (row.repertoire_hymns ?? [])
    .sort((a, b) => a.position - b.position)
    .map((r) => ({
      position: r.position,
      hymn: (r.hymns as HymnRecord | null) ?? null,
      hymn_id: r.hymn_id ?? null,
      service_label: (r.service_label as ServiceLabel | null) ?? null,
    }));
  return { id: row.id, event_name: row.event_name, event_date: row.event_date, created_at: row.created_at, updated_at: row.updated_at, items };
}

export async function createRepertoire(input: SaveRepertoireInput): Promise<string> {
  const validation = validateRepertoireInput(input);
  if (validation) throw new Error(validation);
  const { data, error } = await supabase().rpc("create_repertoire", {
    p_event_name: input.event_name,
    p_event_date: input.event_date,
    p_items: input.items.map((i) => ({ hymn_id: i.hymn_id, service_label: i.service_label ?? null })),
  });
  if (error) throw error;
  return data as string;
}

export async function updateRepertoire(id: string, input: SaveRepertoireInput): Promise<void> {
  const validation = validateRepertoireInput(input);
  if (validation) throw new Error(validation);
  const { error } = await supabase().rpc("update_repertoire", {
    p_id: id,
    p_event_name: input.event_name,
    p_event_date: input.event_date,
    p_items: input.items.map((i) => ({ hymn_id: i.hymn_id, service_label: i.service_label ?? null })),
  });
  if (error) throw error;
}

export async function deleteRepertoire(id: string): Promise<void> {
  const { error } = await supabase().from("repertoires").delete().eq("id", id);
  if (error) throw error;
}
