"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import type { HymnRecord, RepertoireItemInput, SaveRepertoireInput, ServiceLabel } from "@/lib/types";
import { getHymnUsageCounts, isSupabaseConfigured, listHymns } from "@/lib/supabase/queries";
import { isAdmin } from "@/lib/supabase/auth";
import { validateRepertoireInput } from "@/lib/validation";
import { safeErrorMessage } from "@/lib/errors";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Spinner } from "@/components/ui/spinner";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { cn } from "@/lib/utils";
import EventDatePicker from "@/components/repertoire/EventDatePicker";
import ServiceLabelBadge, { SERVICE_LABEL_OPTIONS } from "@/components/repertoire/ServiceLabelBadge";

interface Props {
  initial?: SaveRepertoireInput & { updatedAt?: string };
  onSubmit: (input: SaveRepertoireInput, expectedUpdatedAt?: string) => Promise<void>;
  submitLabel: string;
  onCancel?: () => void;
  onReload?: () => void;
  repertoireId?: string;
}

function todayLocal(): string {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
}

function normalize(value: string): string {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
}

function isStaleError(err: unknown): boolean {
  if (!err) return false;
  if (typeof err === "object") {
    const fields = (err as Record<string, unknown>);
    const candidates: string[] = [];
    for (const key of ["message", "error", "detail", "code"]) {
      const v = fields[key];
      if (typeof v === "string") candidates.push(v);
      else if (v != null) candidates.push(String(v));
    }
    // Respaldo: serializa todo el objeto para no perder el mensaje anidado.
    candidates.push(JSON.stringify(err));
    return candidates.some((s) => s.includes("stale_repertoire") || s.includes("P0001"));
  }
  return String(err).includes("stale_repertoire") || String(err).includes("P0001");
}

export default function RepertoireForm({
  initial,
  onSubmit,
  submitLabel,
  onCancel,
  onReload,
  repertoireId,
}: Props) {
  const [eventName, setEventName] = useState(initial?.event_name ?? "");
  const [eventDate, setEventDate] = useState(initial?.event_date ?? todayLocal());
  const [items, setItems] = useState<RepertoireItemInput[]>(initial?.items ?? []);
  const [hymns, setHymns] = useState<HymnRecord[]>([]);
  const [catalogLoaded, setCatalogLoaded] = useState(false);
  const [admin, setAdmin] = useState(false);
  const [usageCounts, setUsageCounts] = useState<Record<string, number>>({});
  const [query, setQuery] = useState("");
  const [openLabelIndex, setOpenLabelIndex] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [stale, setStale] = useState(false);
  const [saving, setSaving] = useState(false);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isSupabaseConfigured()) {
      setCatalogLoaded(true);
      return;
    }
    void listHymns()
      .then(setHymns)
      .catch((e) => {
        // Detalle solo en consola de desarrollo; al usuario mensaje seguro.
        console.error("[repertoire-form] carga del catálogo:", e);
        setError("No se pudo cargar el catálogo de himnos. Intenta de nuevo.");
      })
      .finally(() => setCatalogLoaded(true));
    void (async () => {
      const isAdminUser = await isAdmin().catch(() => false);
      setAdmin(isAdminUser);
      if (!isAdminUser) return;
      try {
        setUsageCounts(await getHymnUsageCounts());
      } catch {
        setUsageCounts({});
      }
    })();
  }, []);

  const byId = useMemo(() => new Map(hymns.map((h) => [h.id, h])), [hymns]);
  const selected = useMemo(
    () => items.map((item) => ({ item, hymn: byId.get(item.hymn_id) })),
    [items, byId],
  );
  const missingCount = catalogLoaded ? selected.filter((s) => !s.hymn).length : 0;

  const filtered = useMemo(() => {
    const q = normalize(query);
    if (!q) return [];
    return hymns.filter(
      (h) =>
        normalize(String(h.number)).includes(q) ||
        normalize(h.title).includes(q),
    );
  }, [hymns, query]);

  const addHymn = (id: string) => {
    if (!id) return;
    if (items.some((i) => i.hymn_id === id)) return;
    setItems([...items, { hymn_id: id, service_label: null }]);
    setQuery("");
    setError(null);
    searchRef.current?.focus();
  };

  const removeAt = (i: number) => {
    setItems(items.filter((_, idx) => idx !== i));
    setOpenLabelIndex(null);
  };

  const move = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= items.length) return;
    const next = [...items];
    [next[i], next[j]] = [next[j], next[i]];
    setItems(next);
    setOpenLabelIndex(null);
  };

  const reorder = (from: number, to: number) => {
    if (from === to || from < 0 || to < 0 || from >= items.length || to >= items.length) return;
    const next = [...items];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    setItems(next);
    setOpenLabelIndex(null);
  };

  const setLabel = (i: number, value: ServiceLabel | null) => {
    const next = [...items];
    next[i] = { ...next[i], service_label: value };
    setItems(next);
    setOpenLabelIndex(null);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setStale(false);
    const input: SaveRepertoireInput = {
      event_name: eventName.trim(),
      event_date: eventDate,
      items,
    };
    const validation = validateRepertoireInput(input);
    if (validation) {
      setError(validation);
      return;
    }
    if (missingCount > 0) {
      setError("Quita los himnos faltantes antes de guardar.");
      return;
    }
    setSaving(true);
    try {
      await onSubmit(input, initial?.updatedAt);
    } catch (err) {
      if (isStaleError(err)) {
        setStale(true);
        setError("El repertorio cambió desde que lo abriste. Recarga la versión reciente antes de guardar para no sobrescribir cambios.");
      } else {
        // Detalle solo en consola de desarrollo; al usuario mensaje seguro
        // (constitution: Seguridad de Aplicaciones — errores seguros al usuario).
        console.error("[repertoire-form] guardado:", err);
        setError(safeErrorMessage(err, "No se pudo guardar el repertorio. Revisa los datos e inténtalo de nuevo."));
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
      {!isSupabaseConfigured() && (
        <Alert role="alert">
          <AlertTitle>Configuración requerida</AlertTitle>
          <AlertDescription>Configura Supabase para crear/editar repertorios.</AlertDescription>
        </Alert>
      )}
      {error && (
        <Alert role="alert" variant="destructive">
          <AlertTitle>No se pudo guardar</AlertTitle>
          <AlertDescription className="flex flex-col gap-2">
            <p>{error}</p>
            {stale && onReload && (
              <Button type="button" variant="outline" size="sm" onClick={onReload}>
                Recargar versión reciente
              </Button>
            )}
          </AlertDescription>
        </Alert>
      )}
      <FieldGroup className="gap-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field className="gap-1">
            <FieldLabel htmlFor="event_name">Nombre del evento</FieldLabel>
            <Input id="event_name" value={eventName} onChange={(e) => setEventName(e.target.value)} required />
          </Field>
          <Field className="gap-1">
            <FieldLabel htmlFor="event_date">Fecha del evento</FieldLabel>
            <EventDatePicker id="event_date" value={eventDate} onChange={setEventDate} />
          </Field>
        </div>
        <Field className="gap-1">
          <FieldLabel htmlFor="hymn_search">Buscar himno (número o título)</FieldLabel>
          <FieldDescription>Escribe para ver coincidencias; un clic agrega el himno.</FieldDescription>
          <Input
            ref={searchRef}
            id="hymn_search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ej. 120 o gracia"
            autoComplete="off"
          />
          {query.trim() !== "" && (
            <div className="mt-2 max-h-56 overflow-auto rounded-md border border-border bg-card" role="status" aria-live="polite" aria-label="Resultados de búsqueda">
              {filtered.length === 0 ? (
                <p className="p-2 text-sm text-muted-foreground">Sin resultados.</p>
              ) : (
                <ul>
                  {filtered.map((h) => {
                    const added = items.some((i) => i.hymn_id === h.id);
                    const uses = usageCounts[h.id];
                    return (
                      <li key={h.id} className="border-b border-border last:border-b-0">
                        <button
                          type="button"
                          disabled={added}
                          onClick={() => addHymn(h.id)}
                          aria-label={added ? `${h.number}. ${h.title} (ya agregado)` : `Agregar ${h.number}. ${h.title}`}
                          className="flex min-h-9 w-full items-center justify-between gap-2 px-3 py-2 text-left text-sm hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary disabled:cursor-default disabled:opacity-60"
                        >
                          <span className="min-w-0">
                            {h.number}. {h.title}
                          </span>
                          <span className="flex shrink-0 items-center gap-1.5">
                            {admin && typeof uses === "number" && (
                              <Badge variant="secondary" className="text-xs font-normal">Usado: {uses}</Badge>
                            )}
                            {added && <Badge variant="secondary" className="text-xs font-normal">Agregado</Badge>}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          )}
        </Field>
        <div>
          <p className="text-sm font-medium" id="selected-count" role="status" aria-live="polite" aria-label="Himnos del repertorio">
            Himnos del repertorio ({selected.length})
          </p>
          {selected.length === 0 ? (
            <p className="mt-1 text-sm text-muted-foreground">Ningún himno seleccionado.</p>
          ) : (
            <ul className="mt-2 flex flex-col gap-2">
              {selected.map(({ item, hymn: h }, i) => {
                const title = h ? `${h.number}. ${h.title}` : "Himno faltante";
                const labelOpen = openLabelIndex === i;
                return (
                  <li
                    key={`${item.hymn_id}-${i}`}
                    draggable={!saving}
                    onDragStart={() => setDragIndex(i)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      if (dragIndex !== null) reorder(dragIndex, i);
                      setDragIndex(null);
                    }}
                    onDragEnd={() => setDragIndex(null)}
                  >
                    <Card className={cn("p-2", !h && "border-warning-border bg-warning text-warning-foreground")}>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-2">
                          <span className="font-mono text-xs text-muted-foreground">{i + 1}.</span>
                          {h ? (
                            repertoireId ? (
                              <Link
                                className="truncate rounded-sm text-sm font-medium text-primary underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                                href={`/repertorios/detalle/himno?rid=${encodeURIComponent(repertoireId)}&pos=${i + 1}`}
                              >
                                {title}
                              </Link>
                            ) : (
                              <span className="truncate text-sm font-medium">{title}</span>
                            )
                          ) : (
                            <span className="text-sm font-medium">
                              {title} (eliminado del catálogo)
                            </span>
                          )}
                          <ServiceLabelBadge label={item.service_label} />
                        </div>
                        <div className="flex flex-wrap items-center gap-1">
                          <Button type="button" variant="ghost" size="sm" className="min-h-9 min-w-9" onClick={() => move(i, -1)} disabled={i === 0} aria-label={`Subir ${title}`}>↑</Button>
                          <Button type="button" variant="ghost" size="sm" className="min-h-9 min-w-9" onClick={() => move(i, 1)} disabled={i === selected.length - 1} aria-label={`Bajar ${title}`}>↓</Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="min-h-9"
                            aria-expanded={labelOpen}
                            aria-controls={`label-panel-${i}`}
                            aria-label={`+ Etiqueta para ${title}`}
                            onClick={() => setOpenLabelIndex(labelOpen ? null : i)}
                          >
                            {item.service_label ? "Etiqueta" : "+ Etiqueta"}
                          </Button>
                          <Button type="button" variant="ghost" size="sm" className="min-h-9 min-w-9" onClick={() => removeAt(i)} aria-label={`Quitar ${title}`}>×</Button>
                        </div>
                      </div>
                      {labelOpen && (
                        <div className="mt-2">
                          <Separator />
                          <ToggleGroup
                            type="single"
                            variant="outline"
                            size="sm"
                            className="mt-2 justify-start"
                            aria-label="Etiqueta del himno"
                            value={item.service_label ?? ""}
                            onValueChange={(value) => setLabel(i, (value || null) as ServiceLabel | null)}
                          >
                            {SERVICE_LABEL_OPTIONS.map((opt) => (
                              <ToggleGroupItem key={opt.value || "none"} value={opt.value}>
                                {opt.label}
                              </ToggleGroupItem>
                            ))}
                          </ToggleGroup>
                        </div>
                      )}
                    </Card>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </FieldGroup>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={saving || !isSupabaseConfigured()}>
          {saving && <Spinner data-icon="inline-start" aria-hidden="true" />}
          {saving ? "Guardando…" : submitLabel}
        </Button>
        {onCancel && (
          <Button type="button" variant="ghost" onClick={onCancel} disabled={saving}>
            Cancelar
          </Button>
        )}
      </div>
    </form>
  );
}
