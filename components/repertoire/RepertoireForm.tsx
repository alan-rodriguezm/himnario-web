"use client";

import { useEffect, useMemo, useState } from "react";
import type { HymnRecord, SaveRepertoireInput } from "@/lib/types";
import { listHymns } from "@/lib/supabase/queries";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

interface Props {
  initial?: SaveRepertoireInput;
  onSubmit: (input: SaveRepertoireInput) => Promise<void>;
  submitLabel: string;
}

export default function RepertoireForm({ initial, onSubmit, submitLabel }: Props) {
  const [eventName, setEventName] = useState(initial?.event_name ?? "");
  const [eventDate, setEventDate] = useState(initial?.event_date ?? "");
  const [hymnIds, setHymnIds] = useState<string[]>(initial?.hymn_ids ?? []);
  const [hymns, setHymns] = useState<HymnRecord[]>([]);
  const [query, setQuery] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => { void listHymns().then(setHymns).catch((e) => setError(String(e))); }, []);

  const byId = useMemo(() => new Map(hymns.map((h) => [h.id, h])), [hymns]);
  const selected = hymnIds.map((id) => byId.get(id)).filter(Boolean) as HymnRecord[];

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return hymns.slice(0, 30);
    return hymns
      .filter((h) => String(h.number).includes(q) || h.title.toLowerCase().includes(q))
      .slice(0, 30);
  }, [hymns, query]);

  const addHymn = (id: string) => {
    if (!id) return;
    if (hymnIds.includes(id)) { setError("Ese himno ya está en el repertorio."); return; }
    setHymnIds([...hymnIds, id]);
    setQuery("");
    setError(null);
  };
  const removeAt = (i: number) => setHymnIds(hymnIds.filter((_, idx) => idx !== i));
  const move = (i: number, dir: -1 | 1) => {
    const j = i + dir; if (j < 0 || j >= hymnIds.length) return;
    const next = [...hymnIds]; [next[i], next[j]] = [next[j], next[i]]; setHymnIds(next);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!eventName.trim()) return setError("El nombre del evento es requerido.");
    if (!eventDate) return setError("La fecha del evento es requerida.");
    if (hymnIds.length < 1) return setError("Agrega al menos un himno.");
    if (new Set(hymnIds).size !== hymnIds.length) return setError("No se permiten himnos duplicados.");
    setSaving(true);
    try {
      await onSubmit({ event_name: eventName.trim(), event_date: eventDate, hymn_ids: hymnIds });
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4">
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
                const added = hymnIds.includes(h.id);
                return (
                  <li key={h.id} className="flex items-center justify-between gap-2 border-b border-slate-100 p-2 last:border-b-0">
                    <span className="text-sm">{h.number}. {h.title}</span>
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
            {selected.map((h, i) => (
              <li key={h.id}>
                <Card className="flex items-center justify-between gap-2 p-2">
                  <span className="text-sm"><span className="font-mono text-slate-500">{i + 1}.</span> {h.number}. {h.title}</span>
                  <div className="flex gap-1">
                    <Button type="button" variant="ghost" size="sm" onClick={() => move(i, -1)} aria-label={`Subir ${h.title}`}>↑</Button>
                    <Button type="button" variant="ghost" size="sm" onClick={() => move(i, 1)} aria-label={`Bajar ${h.title}`}>↓</Button>
                    <Button type="button" variant="ghost" size="sm" onClick={() => removeAt(i)} aria-label={`Quitar ${h.title}`}>Quitar</Button>
                  </div>
                </Card>
              </li>
            ))}
          </ul>
        )}
      </div>
      <Button type="submit" disabled={saving}>{saving ? "Guardando…" : submitLabel}</Button>
    </form>
  );
}
