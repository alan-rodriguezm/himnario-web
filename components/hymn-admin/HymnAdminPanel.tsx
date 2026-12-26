"use client";

import { useEffect, useMemo, useState } from "react";
import type { HymnRecord } from "@/lib/types";
import { createHymn, deleteHymn, listHymns, updateHymn } from "@/lib/supabase/queries";
import { isAdmin } from "@/lib/supabase/auth";
import { normalizeHymnBody } from "@/lib/hymnBody";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import Link from "next/link";

type Tab = "create" | "edit" | "delete";

function suggestBody(key: string) {
  const k = key.trim() || "C";
  return `${k}
Escribe aquí la primera estrofa
${k}
Escribe aquí la segunda línea

{start_of_chorus}
${k}
Escribe aquí el coro
{end_of_chorus}

${k}
Escribe aquí la siguiente estrofa`;
}

const DEFAULT_BODY_TEMPLATE = suggestBody("C");

function nextHymnNumber(items: HymnRecord[]) {
  const max = items.reduce((m, h) => (Number.isFinite(h.number) && h.number > m ? h.number : m), 0);
  return String(max + 1);
}

function emptyForm(nextNumber: string) {
  return { number: nextNumber, title: "", key: "C", body: suggestBody("C") };
}

function friendlyHymnError(err: unknown, number: number) {
  const msg = err instanceof Error ? err.message : String(err);
  const lower = msg.toLowerCase();
  if (lower.includes("23505") || lower.includes("duplicate key") || lower.includes("hymns_number_key") || lower.includes("already exists")) {
    return `Ya existe un himno con el número ${number}. Elige otro número.`;
  }
  if (lower.includes("row-level security") || lower.includes("permission denied") || lower.includes("not authorized")) {
    return "No tienes permisos para guardar himnos. Inicia sesión con una cuenta de administrador.";
  }
  return msg || "No se pudo guardar el himno.";
}

export function AdminAccessRestricted({ backHref = "/", backLabel = "Volver al inicio" }: { backHref?: string; backLabel?: string }) {
  return (
    <Alert>
      <AlertTitle>Acceso restringido</AlertTitle>
      <AlertDescription>
        <p>Necesitas iniciar sesión con una cuenta de administrador para acceder a esta sección.</p>
        <p className="mt-2">
          <Link className="text-blue-700 underline" href={backHref}>{backLabel}</Link>
        </p>
      </AlertDescription>
    </Alert>
  );
}

export default function HymnAdminPanel({ onChanged }: { onChanged?: () => void }) {
  const [admin, setAdmin] = useState<boolean | null>(null);
  const [items, setItems] = useState<HymnRecord[]>([]);
  const [form, setForm] = useState({ number: "", title: "", key: "C", body: DEFAULT_BODY_TEMPLATE });
  const [editingId, setEditingId] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState<Tab>("create");

  const suggestedNumber = useMemo(() => nextHymnNumber(items), [items]);

  const load = async () => {
    try {
      const data = await listHymns();
      setItems(data);
      setForm((prev) => (prev.number ? prev : emptyForm(nextHymnNumber(data))));
    } catch (e) { setError(e instanceof Error ? e.message : String(e)); }
  };

  useEffect(() => { void isAdmin().then((v) => { setAdmin(v); if (v) void load(); }); }, []);
  useEffect(() => {
    if (tab === "create" && !editingId && !form.number) {
      setForm(emptyForm(suggestedNumber));
    }
  }, [tab, editingId, form.number, suggestedNumber]);

  if (admin === null) return <Card className="p-4 text-sm text-slate-600">Verificando permisos…</Card>;
  if (!admin) return <AdminAccessRestricted backHref="/" backLabel="Volver al himnario" />;

  const reset = () => { setForm(emptyForm(suggestedNumber)); setEditingId(null); };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null); setMsg(null); setBusy(true);
    const number = Number(form.number);
    try {
      const payload = { number, title: form.title, key: form.key, body: normalizeHymnBody(form.body) };
      if (tab === "edit" && editingId) {
        await updateHymn(editingId, payload);
        setMsg("Himno actualizado.");
        setEditingId(null);
      } else {
        await createHymn(payload);
        setMsg("Himno creado.");
      }
      const data = await listHymns();
      setItems(data);
      setForm(emptyForm(nextHymnNumber(data)));
      onChanged?.();
    } catch (err) {
      setError(friendlyHymnError(err, number));
    } finally { setBusy(false); }
  };

  const startEdit = (h: HymnRecord) => {
    setEditingId(h.id);
    setForm({ number: String(h.number), title: h.title, key: h.key, body: normalizeHymnBody(h.body) });
    setMsg(null); setError(null);
    setTab("edit");
  };

  const remove = async (h: HymnRecord) => {
    if (!confirm(`¿Eliminar himno ${h.number} "${h.title}"? Si está en repertorios, se mostrará como "himno faltante".`)) return;
    setError(null); setMsg(null);
    try { await deleteHymn(h.id); setMsg("Himno eliminado."); await load(); onChanged?.(); }
    catch (err) { setError(err instanceof Error ? err.message : String(err)); }
  };

  const applyTemplate = () => {
    setForm((prev) => ({ ...prev, body: suggestBody(prev.key) }));
  };

  const tabBtn = (id: Tab, label: string) => (
    <button
      type="button"
      role="tab"
      aria-selected={tab === id}
      aria-controls={`tab-panel-${id}`}
      id={`tab-${id}`}
      className={`px-3 py-2 text-sm font-medium border-b-2 ${tab === id ? "border-blue-700 text-blue-700" : "border-transparent text-slate-600 hover:text-slate-900"}`}
      onClick={() => {
        setTab(id);
        setMsg(null);
        setError(null);
        if (id === "create") {
          setEditingId(null);
          setForm(emptyForm(nextHymnNumber(items)));
        }
        if (id !== "edit") setEditingId(null);
      }}
    >
      {label}
    </button>
  );

  return (
    <Card className="space-y-4 p-4">
      <h2 className="text-lg font-semibold">Administrar himnos</h2>

      <div role="tablist" aria-label="Acciones de himnos" className="flex gap-1 border-b border-slate-200">
        {tabBtn("create", "Crear")}
        {tabBtn("edit", "Editar")}
        {tabBtn("delete", "Eliminar")}
      </div>

      {msg && <p className="rounded border border-green-200 bg-green-50 p-2 text-sm text-green-800" role="status">{msg}</p>}
      {error && <p className="rounded border border-red-200 bg-red-50 p-2 text-sm text-red-800" role="alert">{error}</p>}

      {(tab === "create" || tab === "edit") && (
        <div role="tabpanel" id={`tab-panel-${tab}`} aria-labelledby={`tab-${tab}`} className="space-y-3">
          {tab === "edit" && !editingId && (
            <div className="space-y-2">
              <p className="text-sm text-slate-600">Selecciona un himno para editar.</p>
              <div className="max-h-64 overflow-auto rounded border border-slate-200">
                <ul>
                  {items.map((h) => (
                    <li key={h.id} className="flex items-center justify-between gap-2 border-b border-slate-100 p-2 text-sm last:border-b-0">
                      <span>{h.number}. {h.title}</span>
                      <Button type="button" size="sm" variant="secondary" onClick={() => startEdit(h)}>Editar</Button>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {(tab === "create" || editingId) && (
            <form onSubmit={submit} className="space-y-3">
              {tab === "edit" && editingId && <p className="text-sm text-slate-600">Editando himno seleccionado.</p>}
              {tab === "create" && <p className="text-sm text-slate-600">Número sugerido: siguiente disponible ({suggestedNumber}).</p>}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="block text-sm font-medium" htmlFor="hymn_number">Número</label>
                  <input id="hymn_number" type="number" min={1} className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2" value={form.number} onChange={(e) => setForm({ ...form, number: e.target.value })} required />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium" htmlFor="hymn_title">Título</label>
                  <input id="hymn_title" className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium" htmlFor="hymn_key">Tonalidad</label>
                <input id="hymn_key" className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2" value={form.key} onChange={(e) => setForm({ ...form, key: e.target.value })} placeholder="Ej. C, G, Am" />
              </div>
              <div>
                <div className="flex items-center justify-between gap-2">
                  <label className="block text-sm font-medium" htmlFor="hymn_body">Letra/acordes (ChordPro)</label>
                  <Button type="button" variant="ghost" size="sm" onClick={applyTemplate}>Usar plantilla</Button>
                </div>
                <textarea id="hymn_body" rows={10} className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 font-mono text-sm" value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} placeholder={suggestBody("C")} />
                <p className="mt-1 text-xs text-slate-500">Escribe solo el contenido del himno (letra y acordes). Coloca cada acorde en su propia línea, encima de la letra, sin corchetes. No incluyas número, título ni tonalidad aquí; esos campos ya están arriba. Marca coro con <span className="font-mono">{`{start_of_chorus}`}</span> y <span className="font-mono">{`{end_of_chorus}`}</span>.</p>
              </div>
              <div className="flex gap-2">
                <Button type="submit" disabled={busy}>{busy ? "Guardando…" : tab === "edit" ? "Actualizar himno" : "Crear himno"}</Button>
                {tab === "edit" && editingId && <Button type="button" variant="ghost" onClick={reset}>Cancelar</Button>}
              </div>
            </form>
          )}
        </div>
      )}

      {tab === "delete" && (
        <div role="tabpanel" id="tab-panel-delete" aria-labelledby="tab-delete" className="space-y-2">
          <p className="text-sm text-slate-600">Eliminar un himno lo quita del catálogo. Si está en repertorios, quedará como &quot;himno faltante&quot;.</p>
          <div className="max-h-72 overflow-auto rounded border border-slate-200">
            <ul>
              {items.map((h) => (
                <li key={h.id} className="flex items-center justify-between gap-2 border-b border-slate-100 p-2 text-sm last:border-b-0">
                  <span>{h.number}. {h.title}</span>
                  <Button type="button" size="sm" variant="destructive" onClick={() => void remove(h)}>Eliminar</Button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </Card>
  );
}
