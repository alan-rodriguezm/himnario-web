"use client";

import { Pencil, Plus, Trash2, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { UserFacingError } from "@/lib/errors";
import type { HymnRecord } from "@/lib/types";

export type HymnCrudMode = "create" | "edit" | null;
export type HymnForm = { number: string; title: string; key: string; body: string };
export type HymnCrudNotice = { kind: "success" | "error"; text: string } | null;

export interface HymnCrudActionsProps {
  mode: HymnCrudMode;
  form: HymnForm;
  busy: boolean;
  notice: HymnCrudNotice;
  secondsLeft: number;
  selectedRecord: HymnRecord | null;
  onFormChange: (form: HymnForm) => void;
  onOpenCreate: () => void;
  onOpenEdit: () => void;
  onDelete: () => void;
  onClose: () => void;
  onNoticeClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
}

export function suggestBody(key: string) {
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

export function nextHymnNumber(items: HymnRecord[]) {
  const max = items.reduce((m, h) => (Number.isFinite(h.number) && h.number > m ? h.number : m), 0);
  return max + 1;
}

export function friendlyHymnError(err: unknown, number: number) {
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
  notice: NonNullable<HymnCrudNotice>;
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
  mode,
  form,
  busy,
  notice,
  secondsLeft,
  selectedRecord,
  onFormChange,
  onOpenCreate,
  onOpenEdit,
  onDelete,
  onClose,
  onNoticeClose,
  onSubmit,
}: HymnCrudActionsProps) {
  if (mode === null) {
    return (
      <>
        {notice && <Toast notice={notice} secondsLeft={secondsLeft} onClose={onNoticeClose} />}

        <div role="group" aria-label="Acciones de administración" className="flex flex-wrap items-center gap-2">
          <Button type="button" variant="outline" size="sm" onClick={onOpenCreate} className="gap-1.5">
            <Plus className="h-4 w-4" aria-hidden="true" />
            Agregar
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onOpenEdit}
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
            onClick={onDelete}
            disabled={!selectedRecord || busy}
            className="gap-1.5 text-red-700 hover:bg-red-50 hover:text-red-800"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            Eliminar
          </Button>
        </div>
      </>
    );
  }

  return (
    <>
      {notice && <Toast notice={notice} secondsLeft={secondsLeft} onClose={onNoticeClose} />}

      <Card className="p-4">
        <div className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-2 border-b pb-3">
          <h2 id="hymn-title" className="flex-1 text-xl font-semibold sm:text-2xl">
            {mode === "edit" ? "Editar himno" : "Nuevo himno"}
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            <Button type="submit" form="hymn-crud-form" disabled={busy}>
              {busy ? "Guardando…" : mode === "edit" ? "Actualizar" : "Crear"}
            </Button>
            <Button type="button" variant="ghost" onClick={onClose} disabled={busy}>
              Cancelar
            </Button>
            <Button type="button" variant="ghost" size="icon" aria-label="Cerrar" title="Cerrar" onClick={onClose} disabled={busy}>
              <X className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
        </div>
        <form id="hymn-crud-form" onSubmit={onSubmit} className="space-y-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="block text-sm font-medium" htmlFor="crud_number">Número</label>
              <input id="crud_number" type="number" min={1} className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2" value={form.number} onChange={(e) => onFormChange({ ...form, number: e.target.value })} required />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium" htmlFor="crud_title">Título</label>
              <input id="crud_title" className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2" value={form.title} onChange={(e) => onFormChange({ ...form, title: e.target.value })} required />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium" htmlFor="crud_key">Tonalidad</label>
            <input id="crud_key" className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2" value={form.key} onChange={(e) => onFormChange({ ...form, key: e.target.value })} placeholder="Ej. C, G, Am" />
          </div>
          <div>
            <div className="flex items-center justify-between gap-2">
              <label className="block text-sm font-medium" htmlFor="crud_body">Letra/acordes</label>
              <Button type="button" variant="ghost" size="sm" onClick={() => onFormChange({ ...form, body: suggestBody(form.key) })}>Usar plantilla</Button>
            </div>
            <textarea id="crud_body" rows={10} className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 font-mono text-sm" value={form.body} onChange={(e) => onFormChange({ ...form, body: e.target.value })} placeholder={suggestBody("C")} />
            <p className="mt-1 text-xs text-slate-500">Cada acorde en su propia línea, encima de la letra, sin corchetes. Marca coro con <span className="font-mono">{`{start_of_chorus}`}</span> y <span className="font-mono">{`{end_of_chorus}`}</span>.</p>
          </div>
        </form>
      </Card>
    </>
  );
}
