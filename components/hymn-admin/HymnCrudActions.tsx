"use client";

import { useEffect, useMemo, useState } from "react";
import { Pencil, Plus, Trash2, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { normalizeHymnBody } from "@/lib/hymnBody";
import { UserFacingError } from "@/lib/errors";
import { isAdmin } from "@/lib/supabase/auth";
import { createHymn, deleteHymn, updateHymn } from "@/lib/supabase/queries";
import type { HymnRecord } from "@/lib/types";
import HymnUsagePanel from "@/components/hymn-admin/HymnUsagePanel";

type Mode = "create" | "edit" | null;
type Notice = { kind: "success" | "error"; text: string } | null;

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

function nextHymnNumber(items: HymnRecord[]) {
  const max = items.reduce((m, h) => (Number.isFinite(h.number) && h.number > m ? h.number : m), 0);
  return max + 1;
}

function friendlyHymnError(err: unknown, number: number) {
  if (err instanceof UserFacingError) return err.message;
  const msg = err instanceof Error ? err.message : String(err);
  const lower = msg.toLowerCase();
  if (lower.includes("23505") || lower.includes("duplicate key") || lower.includes("hymns_number_key") || lower.includes("already exists")) {
    return `Ya existe un himno con el número ${number}. Elige otro número.`;
  }
  if (lower.includes("row-level security") || lower.includes("permission denied") || lower.includes("not authorized")) {
    return "No tienes permisos para guardar himnos. Inicia sesión con una cuenta de administrador.";
  }
  // Error interno no reconocido: detalle solo en consola de desarrollo;
  // al usuario mensaje seguro (constitution: Seguridad de Aplicaciones).
  console.error("[hymn-admin] guardar himno:", err);
  return "No se pudo guardar el himno. Intenta de nuevo.";
}

function Toast({
  notice,
  secondsLeft,
  onClose,
}: {
  notice: NonNullable<Notice>;
  secondsLeft: number;
  onClose: () => void;
}) {
  const isError = notice.kind === "error";
  return (
    <div className="pointer-events-none fixed right-4 top-4 z-50 flex w-[min(24rem,calc(100vw-2rem))] justify-end">
      <div
        role={isError ? "alert" : "status"}
        aria-live={isError ? "assertive" : "polite"}
        className={[
          "pointer-events-auto w-full rounded-md border p-3 shadow-lg",
          isError ? "border-red-200 bg-red-50 text-red-900" : "border-green-200 bg-green-50 text-green-900",
        ].join(" ")}
      >
        <div className="flex items-start gap-2">
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium">{notice.text}</p>
            <p className="mt-1 text-xs opacity-80">Se cierra en {secondsLeft}</p>
          </div>
          <button
            type="button"
            aria-label="Cerrar mensaje"
            onClick={onClose}
            className="rounded p-1 hover:bg-black/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}

export default function HymnCrudActions({
  selectedRecord,
  allRecords,
  onMutated,
}: {
  selectedRecord: HymnRecord | null;
  allRecords: HymnRecord[];
  onMutated: (selectNumber?: number) => Promise<void> | void;
}) {
  const [admin, setAdmin] = useState(false);
  const [mode, setMode] = useState<Mode>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);
  const [secondsLeft, setSecondsLeft] = useState(3);
  const [form, setForm] = useState({ number: "", title: "", key: "C", body: "" });

  useEffect(() => {
    void isAdmin().then(setAdmin).catch(() => setAdmin(false));
  }, []);

  useEffect(() => {
    if (!notice) return;
    setSecondsLeft(3);
    const id = window.setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) {
          window.clearInterval(id);
          setNotice(null);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [notice]);

  const suggested = useMemo(() => nextHymnNumber(allRecords), [allRecords]);
  if (!admin) return null;

  const show = (kind: "success" | "error", text: string) => setNotice({ kind, text });

  const openCreate = () => {
    setForm({ number: String(suggested), title: "", key: "C", body: suggestBody("C") });
    setMode("create");
  };

  const openEdit = () => {
    if (!selectedRecord) return;
    setForm({
      number: String(selectedRecord.number),
      title: selectedRecord.title,
      key: selectedRecord.key || "C",
      body: normalizeHymnBody(selectedRecord.body),
    });
    setMode("edit");
  };

  const close = () => {
    if (busy) return;
    setMode(null);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const number = Number(form.number);
    try {
      const payload = { number, title: form.title, key: form.key, body: normalizeHymnBody(form.body) };
      if (mode === "edit" && selectedRecord) {
        await updateHymn(selectedRecord.id, payload);
        show("success", "Himno actualizado.");
      } else {
        await createHymn(payload);
        show("success", "Himno creado.");
      }
      setMode(null);
      await onMutated(number);
    } catch (err) {
      show("error", friendlyHymnError(err, number));
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!selectedRecord) return;
    if (!confirm(`¿Eliminar "${selectedRecord.number}. ${selectedRecord.title}"? Si está en repertorios, se mostrará como faltante.`)) return;
    setBusy(true);
    try {
      await deleteHymn(selectedRecord.id);
      show("success", "Himno eliminado.");
      await onMutated();
    } catch (err) {
      console.error("[hymn-admin] eliminar himno:", err);
      show("error", "No se pudo eliminar el himno. Intenta de nuevo.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-3">
      {notice && <Toast notice={notice} secondsLeft={secondsLeft} onClose={() => setNotice(null)} />}

      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" variant="outline" size="sm" onClick={openCreate} className="gap-1.5">
          <Plus className="h-4 w-4" aria-hidden="true" />
          Agregar
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={openEdit}
          disabled={!selectedRecord}
          className="gap-1.5"
        >
          <Pencil className="h-4 w-4" aria-hidden="true" />
          Editar
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => void remove()}
          disabled={!selectedRecord || busy}
          className="gap-1.5 text-red-700 hover:bg-red-50 hover:text-red-800"
        >
          <Trash2 className="h-4 w-4" aria-hidden="true" />
          Eliminar
        </Button>
      </div>

      {mode && (
        <Card className="p-4">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h3 className="text-base font-semibold">{mode === "edit" ? "Editar himno" : "Nuevo himno"}</h3>
            <Button type="button" variant="ghost" size="icon" aria-label="Cerrar" title="Cerrar" onClick={close}>
              <X className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
          <form onSubmit={submit} className="space-y-3">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="block text-sm font-medium" htmlFor="crud_number">Número</label>
                <input id="crud_number" type="number" min={1} className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2" value={form.number} onChange={(e) => setForm({ ...form, number: e.target.value })} required />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-sm font-medium" htmlFor="crud_title">Título</label>
                <input id="crud_title" className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium" htmlFor="crud_key">Tonalidad</label>
              <input id="crud_key" className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2" value={form.key} onChange={(e) => setForm({ ...form, key: e.target.value })} placeholder="Ej. C, G, Am" />
            </div>
            <div>
              <div className="flex items-center justify-between gap-2">
                <label className="block text-sm font-medium" htmlFor="crud_body">Letra/acordes</label>
                <Button type="button" variant="ghost" size="sm" onClick={() => setForm((p) => ({ ...p, body: suggestBody(p.key) }))}>Usar plantilla</Button>
              </div>
              <textarea id="crud_body" rows={10} className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 font-mono text-sm" value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} placeholder={suggestBody("C")} />
              <p className="mt-1 text-xs text-slate-500">Cada acorde en su propia línea, encima de la letra, sin corchetes. Marca coro con <span className="font-mono">{`{start_of_chorus}`}</span> y <span className="font-mono">{`{end_of_chorus}`}</span>.</p>
            </div>
            <div className="flex gap-2">
              <Button type="submit" disabled={busy}>{busy ? "Guardando…" : mode === "edit" ? "Actualizar" : "Crear"}</Button>
              <Button type="button" variant="ghost" onClick={close} disabled={busy}>Cancelar</Button>
            </div>
          </form>
        </Card>
      )}

      {selectedRecord && !mode && (
        <HymnUsagePanel
          hymnId={selectedRecord.id}
          hymnLabel={`${selectedRecord.number}. ${selectedRecord.title}`}
        />
      )}
    </div>
  );
}
