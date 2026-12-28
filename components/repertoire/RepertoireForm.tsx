"use client";

import { useEffect, useMemo, useState } from "react";
import type { HymnRecord, RepertoireItemInput, SaveRepertoireInput, ServiceLabel } from "@/lib/types";
import { getHymnUsageCounts, isSupabaseConfigured, listHymns } from "@/lib/supabase/queries";
import { isAdmin } from "@/lib/supabase/auth";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import ServiceLabelBadge, { SERVICE_LABEL_OPTIONS } from "@/components/repertoire/ServiceLabelBadge";

interface Props {
  initial?: SaveRepertoireInput;
  onSubmit: (input: SaveRepertoireInput) => Promise<void>;
  submitLabel: string;
}

export default function RepertoireForm({ initial, onSubmit, submitLabel }: Props) {
  const [eventName, setEventName] = useState(initial?.event_name ?? "");
  const [eventDate, setEventDate] = useState(initial?.event_date ?? "");
  const [items, setItems] = useState<RepertoireItemInput[]>(initial?.items ?? []);
  const [hymns, setHymns] = useState<HymnRecord[]>([]);
  const [usageCounts, setUsageCounts] = useState<Record<string, number>>({});
  const [query, setQuery] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isSupabaseConfigured()) return;
    void listHymns().then(setHymns).catch((e) => setError(e instanceof Error ? e.message : String(e)));
    void (async () => {
      const admin = await isAdmin().catch(() => false);
      if (!admin) return;
      try {
        setUsageCounts(await getHymnUsageCounts());
      } catch {
        // Non-blocking: selection still works without usage counts.
      }
    })();
  }, []);

  const byId = useMemo(() => new Map(hymns.map((h) => [h.id, h])), [hymns]);
  const selected = items
    .map((item) => {
      const hymn = byId.get(item.hymn_id);
      return hymn ? { item, hymn } : null;
    })
    .filter(Boolean) as Array<{ item: RepertoireItemInput; hymn: HymnRecord }>;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return hymns.slice(0, 30);
    return hymns
      .filter((h) => String(h.number).includes(q) || h.title.toLowerCase().includes(q))
      .slice(0, 30);
  }, [hymns, query]);

  const addHymn = (id: string) => {
    if (!id) return;
    if (items.some((i) => i.hymn_id === id)) { setError("Ese himno ya está en el repertorio."); return; }
    setItems([...items, { hymn_id: id, service_label: null }]);
    setQuery("");
    setError(null);
  };
  const removeAt = (i: number) => setItems(items.filter((_, idx) => idx !== i));
  const move = (i: number, dir: -1 | 1) => {
    const j = i + dir; if (j < 0 || j >= items.length) return;
    const next = [...items]; [next[i], next[j]] = [next[j], next[i]]; setItems(next);
  };
  const setLabel = (i: number, value: string) => {
    const next = [...items];
    next[i] = { ...next[i], service_label: (value || null) as ServiceLabel | null };
    setItems(next);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!eventName.trim()) return setError("El nombre del evento es requerido.");
    if (!eventDate) return setError("La fecha del evento es requerida.");
    if (items.length < 1) return setError("Agrega al menos un himno.");
    if (new Set(items.map((i) => i.hymn_id)).size !== items.length) return setError("No se permiten himnos duplicados.");
    setSaving(true);
    try {
      await onSubmit({ event_name: eventName.trim(), event_date: eventDate, items });
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      {!isSupabaseConfigured() && <div className="rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900" role="alert">Configura Supabase para crear/editar repertorios.</div>}
      {error && <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800" role="alert">{error}</div>}
      <div>
        <label className="block text-sm font-medium text-slate-700" htmlFor="event_name">Nombre del evento</label>
        <input id="event_name" className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2" value={eventName} onChange={(e) => setEventName(e.target.value)} required />
      </div>
      <div>
        <label className="block text-sm font-medium text-slate-700" htmlFor="event_date">Fecha del evento</label>
        <input id="event_date" type="date" className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2" value={eventDate} onChange={(e) => setEventDate(e.target.value)} required />
      </div>
      <div>
        <label className="block text-sm font-medium text-slate-700" htmlFor="hymn_search">Buscar himno (número o título)</label>
        <input
          id="hymn_search"
          className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Ej. 120 o gracia"
          autoComplete="off"
        />
        <div className="mt-2 max-h-56 overflow-auto rounded-md border border-slate-200 bg-white">
          {filtered.length === 0 ? (
            <p className="p-2 text-sm text-slate-500">Sin resultados.</p>
          ) : (
            <ul>
              {filtered.map((h) => {
                const added = items.some((i) => i.hymn_id === h.id);
                const uses = usageCounts[h.id];
                return (
                  <li key={h.id} className="flex items-center justify-between gap-2 border-b border-slate-100 p-2 last:border-b-0">
                    <span className="min-w-0 text-sm">
                      {h.number}. {h.title}
                      {typeof uses === "number" && (
                        <span className="ml-2 text-xs text-slate-500">Usado: {uses}</span>
                      )}
                    </span>
                    <Button type="button" size="sm" variant={added ? "ghost" : "secondary"} disabled={added} onClick={() => addHymn(h.id)}>
                      {added ? "Agregado" : "Agregar"}
                    </Button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
        <p className="mt-1 text-xs text-slate-500">Mostrando hasta 30 resultados.</p>
      </div>
      <div>
        <p className="block text-sm font-medium text-slate-700">Himnos del repertorio ({selected.length})</p>
        {selected.length === 0 ? <p className="mt-1 text-sm text-slate-500">Ningún himno seleccionado.</p> : (
          <ul className="mt-2 space-y-2">
            {selected.map(({ item, hymn: h }, i) => (
              <li key={h.id}>
                <Card className="flex flex-col gap-2 p-2 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <span className="text-sm">
                      <span className="font-mono text-slate-500">{i + 1}.</span> {h.number}. {h.title}
                      {typeof usageCounts[h.id] === "number" && (
                        <span className="ml-2 text-xs text-slate-500">Usado: {usageCounts[h.id]}</span>
                      )}
                    </span>
                    <div className="mt-1"><ServiceLabelBadge label={item.service_label} /></div>
                  </div>
                  <div className="flex flex-wrap items-center gap-1">
                    <label className="sr-only" htmlFor={`label-${h.id}`}>Etiqueta para {h.title}</label>
                    <select
                      id={`label-${h.id}`}
                      className="rounded-md border border-slate-300 bg-white px-2 py-1 text-sm"
                      value={item.service_label ?? ""}
                      onChange={(e) => setLabel(i, e.target.value)}
                    >
                      {SERVICE_LABEL_OPTIONS.map((opt) => (
                        <option key={opt.value || "none"} value={opt.value}>{opt.label}</option>
                      ))}
                    </select>
                    <Button type="button" variant="ghost" size="sm" onClick={() => move(i, -1)} aria-label={`Subir ${h.title}`}>↑</Button>
                    <Button type="button" variant="ghost" size="sm" onClick={() => move(i, 1)} aria-label={`Bajar ${h.title}`}>↓</Button>
                    <Button type="button" variant="ghost" size="sm" onClick={() => removeAt(i)} aria-label={`Quitar ${h.title}`}>Quitar</Button>
                  </div>
                </Card>
              </li>
            ))}
          </ul>
        )}
        {items.length > selected.length && <p className="mt-2 text-sm text-amber-800">Algunos himnos seleccionados ya no existen en el catálogo. Quita las filas faltantes antes de guardar.</p>}
      </div>
      <Button type="submit" disabled={saving || !isSupabaseConfigured()}>{saving ? "Guardando…" : submitLabel}</Button>
    </form>
  );
}
