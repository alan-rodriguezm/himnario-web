"use client";

import { Pencil, Plus, Trash2, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { UserFacingError } from "@/lib/errors";
import type { HymnRecord } from "@/lib/types";

export type HymnCrudMode = "create" | "edit" | null;
export type HymnForm = { number: string; title: string; key: string; body: string };

export interface HymnCrudActionsProps {
  mode: HymnCrudMode;
  form: HymnForm;
  busy: boolean;
  selectedRecord: HymnRecord | null;
  onFormChange: (form: HymnForm) => void;
  onOpenCreate: () => void;
  onOpenEdit: () => void;
  onDelete: () => void;
  onClose: () => void;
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

export default function HymnCrudActions({
  mode,
  form,
  busy,
  selectedRecord,
  onFormChange,
  onOpenCreate,
  onOpenEdit,
  onDelete,
  onClose,
  onSubmit,
}: HymnCrudActionsProps) {
  if (mode === null) {
    return (
      <div role="group" aria-label="Acciones de administración" className="flex flex-wrap items-center gap-2">
        <Button type="button" variant="outline" size="sm" onClick={onOpenCreate} className="gap-1.5">
          <Plus data-icon="inline-start" aria-hidden="true" />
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
          <Pencil data-icon="inline-start" aria-hidden="true" />
          Editar
        </Button>
        <Button
          type="button"
          variant="destructive"
          size="sm"
          onClick={onDelete}
          disabled={!selectedRecord || busy}
          className="gap-1.5"
        >
          <Trash2 data-icon="inline-start" aria-hidden="true" />
          Eliminar
        </Button>
      </div>
    );
  }

  return (
    <Card className="p-4">
      <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-2">
        <h2 id="hymn-title" className="flex-1 text-xl font-semibold sm:text-2xl">
          {mode === "edit" ? "Editar himno" : "Nuevo himno"}
        </h2>
        <div className="flex flex-wrap items-center gap-2">
          <Button type="submit" form="hymn-crud-form" disabled={busy}>
            {busy && <Spinner data-icon="inline-start" aria-hidden="true" />}
            {busy ? "Guardando…" : mode === "edit" ? "Actualizar" : "Crear"}
          </Button>
          <Button type="button" variant="ghost" onClick={onClose} disabled={busy}>
            Cancelar
          </Button>
          <Button type="button" variant="ghost" size="icon" aria-label="Cerrar" title="Cerrar" onClick={onClose} disabled={busy}>
            <X aria-hidden="true" />
          </Button>
        </div>
      </div>
      <Separator className="mb-4" />
      <form id="hymn-crud-form" onSubmit={onSubmit}>
        <FieldGroup className="gap-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Field className="gap-1">
              <FieldLabel htmlFor="crud_number">Número</FieldLabel>
              <Input id="crud_number" type="number" min={1} value={form.number} onChange={(e) => onFormChange({ ...form, number: e.target.value })} required />
            </Field>
            <Field className="gap-1 sm:col-span-2">
              <FieldLabel htmlFor="crud_title">Título</FieldLabel>
              <Input id="crud_title" value={form.title} onChange={(e) => onFormChange({ ...form, title: e.target.value })} required />
            </Field>
          </div>
          <Field className="gap-1">
            <FieldLabel htmlFor="crud_key">Tonalidad</FieldLabel>
            <Input id="crud_key" value={form.key} onChange={(e) => onFormChange({ ...form, key: e.target.value })} placeholder="Ej. C, G, Am" />
          </Field>
          <Field className="gap-1">
            <div className="flex items-center justify-between gap-2">
              <FieldLabel htmlFor="crud_body">Letra/acordes</FieldLabel>
              <Button type="button" variant="ghost" size="sm" onClick={() => onFormChange({ ...form, body: suggestBody(form.key) })}>Usar plantilla</Button>
            </div>
            <Textarea id="crud_body" rows={10} className="font-mono" value={form.body} onChange={(e) => onFormChange({ ...form, body: e.target.value })} placeholder={suggestBody("C")} />
            <FieldDescription>
              Cada acorde en su propia línea, encima de la letra, sin corchetes. Marca coro con{" "}
              <span className="font-mono">{`{start_of_chorus}`}</span> y{" "}
              <span className="font-mono">{`{end_of_chorus}`}</span>.
            </FieldDescription>
          </Field>
        </FieldGroup>
      </form>
    </Card>
  );
}
