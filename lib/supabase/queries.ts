import { createClient } from "@/lib/supabase/client";
import type { HymnRecord, HymnUsageDetail, HymnUsageRow, HymnUsageSummary, Repertoire, RepertoireWithHymns, SaveRepertoireInput, ServiceLabel } from "@/lib/types";
import { validateHymnInput, validateRepertoireInput } from "@/lib/validation";
import { composeHymnBody, normalizeHymnBody } from "@/lib/hymnBody";
import { UserFacingError } from "@/lib/errors";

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
  if (validation) throw new UserFacingError(validation);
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
  if (validation) throw new UserFacingError(validation);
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
    .select("id, event_name, event_date, created_at, updated_at, repertoire_hymns(count)")
    .order("event_date", { ascending: false })
    .order("created_at", { ascending: false });
  if (error) throw error;
  const rows = (data ?? []) as unknown as Array<
    Repertoire & { repertoire_hymns?: Array<{ count: number }> }
  >;
  return rows.map(({ repertoire_hymns, ...repertoire }) => ({
    ...repertoire,
    hymns_count: repertoire_hymns?.[0]?.count ?? 0,
  }));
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
  if (validation) throw new UserFacingError(validation);
  const { data, error } = await supabase().rpc("create_repertoire", {
    p_event_name: input.event_name,
    p_event_date: input.event_date,
    p_items: input.items.map((i) => ({ hymn_id: i.hymn_id, service_label: i.service_label ?? null })),
  });
  if (error) throw error;
  return data as string;
}

export async function updateRepertoire(
  id: string,
  input: SaveRepertoireInput,
  expectedUpdatedAt?: string,
): Promise<void> {
  const validation = validateRepertoireInput(input);
  if (validation) throw new UserFacingError(validation);
  const { error } = expectedUpdatedAt
    ? await supabase().rpc("update_repertoire_with_version", {
        p_id: id,
        p_event_name: input.event_name,
        p_event_date: input.event_date,
        p_items: input.items.map((i) => ({ hymn_id: i.hymn_id, service_label: i.service_label ?? null })),
        p_expected_updated_at: expectedUpdatedAt,
      })
    : await supabase().rpc("update_repertoire", {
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

type UsageJoinRow = {
  hymn_id: string | null;
  repertoire_id: string;
  repertoires: { event_name: string; event_date: string; created_at: string } | null;
};

async function listUsageJoins(): Promise<UsageJoinRow[]> {
  const { data, error } = await supabase()
    .from("repertoire_hymns")
    .select("hymn_id, repertoire_id, repertoires(event_name, event_date, created_at)");
  if (error) throw error;
  return (data ?? []) as unknown as UsageJoinRow[];
}

export async function getHymnUsageSummary(): Promise<HymnUsageSummary> {
  const [hymns, joins] = await Promise.all([listHymns(), listUsageJoins()]);
  const counts = new Map<string, Set<string>>();
  const missingRepertoires = new Set<string>();

  for (const row of joins) {
    if (!row.repertoire_id) continue;
    if (!row.hymn_id) {
      missingRepertoires.add(row.repertoire_id);
      continue;
    }
    const set = counts.get(row.hymn_id) ?? new Set<string>();
    set.add(row.repertoire_id);
    counts.set(row.hymn_id, set);
  }

  const rows: HymnUsageRow[] = hymns.map((h) => ({
    hymn_id: h.id,
    number: h.number,
    title: h.title,
    usage_count: counts.get(h.id)?.size ?? 0,
  }));
  rows.sort((a, b) => b.usage_count - a.usage_count || a.number - b.number);

  return { rows, missing: { usage_count: missingRepertoires.size } };
}

export async function getHymnUsageDetail(hymnId: string): Promise<HymnUsageDetail> {
  const { data, error } = await supabase()
    .from("repertoire_hymns")
    .select("repertoire_id, repertoires(id, event_name, event_date, created_at)")
    .eq("hymn_id", hymnId);
  if (error) throw error;

  const byId = new Map<string, { repertoire_id: string; event_name: string; event_date: string; created_at: string }>();
  for (const row of (data ?? []) as unknown as Array<{ repertoire_id: string; repertoires: { id: string; event_name: string; event_date: string; created_at: string } | null }>) {
    const rep = row.repertoires;
    if (!rep?.id) continue;
    byId.set(rep.id, {
      repertoire_id: rep.id,
      event_name: rep.event_name,
      event_date: rep.event_date,
      created_at: rep.created_at,
    });
  }

  const repertoires = [...byId.values()]
    .sort((a, b) => b.event_date.localeCompare(a.event_date) || b.created_at.localeCompare(a.created_at))
    .map(({ repertoire_id, event_name, event_date }) => ({ repertoire_id, event_name, event_date }));

  return { hymn_id: hymnId, usage_count: repertoires.length, repertoires };
}

export async function getHymnUsageCounts(): Promise<Record<string, number>> {
  const joins = await listUsageJoins();
  const counts = new Map<string, Set<string>>();
  for (const row of joins) {
    if (!row.hymn_id || !row.repertoire_id) continue;
    const set = counts.get(row.hymn_id) ?? new Set<string>();
    set.add(row.repertoire_id);
    counts.set(row.hymn_id, set);
  }
  const out: Record<string, number> = {};
  for (const [id, set] of counts.entries()) out[id] = set.size;
  return out;
}
