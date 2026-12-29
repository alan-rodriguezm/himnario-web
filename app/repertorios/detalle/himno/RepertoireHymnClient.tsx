"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ChevronLeft, ChevronRight, ArrowLeft } from "lucide-react";
import HymnDisplay from "@/components/HymnDisplay";
import ServiceLabelBadge from "@/components/repertoire/ServiceLabelBadge";
import { getRepertoireWithHymns } from "@/lib/supabase/queries";
import type { RepertoireWithHymns } from "@/lib/types";
import { parseCatalog } from "@/lib/parser";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export default function RepertoireHymnClient() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const rid = searchParams.get("rid") ?? "";
  const pos = Number(searchParams.get("pos") ?? "1");
  const [rep, setRep] = useState<RepertoireWithHymns | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!rid) { setLoading(false); return; }
    let cancelled = false;
    setLoading(true);
    void getRepertoireWithHymns(rid)
      .then((data) => { if (!cancelled) setRep(data); })
      .catch((e) => {
        console.error("[repertorio-himno] carga:", e);
        if (!cancelled) setError("No se pudo cargar el repertorio. Intenta de nuevo.");
      })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [rid]);

  const current = useMemo(() => rep?.items.find((i) => i.position === pos) ?? null, [rep, pos]);
  const maxPos = rep?.items.length ?? 0;
  const hasPrev = pos > 1;
  const hasNext = pos < maxPos;
  const [offset, setOffset] = useState(0);
  useEffect(() => { setOffset(0); }, [pos]);
  const parsed = useMemo(() => {
    if (!current?.hymn) return null;
    const synthetic = `{number: ${current.hymn.number}} {title: ${current.hymn.title}} {key: ${current.hymn.key ?? ""}}
${current.hymn.body ?? ""}`;
    const catalog = parseCatalog(synthetic, "repertoire/hymn");
    return catalog.hymns[0] ?? null;
  }, [current]);

  const go = (nextPos: number) => {
    if (!rep) return;
    if (nextPos < 1 || nextPos > maxPos) return;
    router.push(`/repertorios/detalle/himno?rid=${encodeURIComponent(rep.id)}&pos=${nextPos}`);
  };

  if (loading) return <Card className="p-4">Cargando…</Card>;
  if (error) return <Card className="p-4 text-red-700" role="alert">Error: {error}</Card>;
  if (!rid || !rep) return <Card className="p-4">Repertorio no encontrado. <Link className="text-blue-700 underline" href="/repertorios">Volver</Link></Card>;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="space-y-1">
          <Link className="inline-flex items-center gap-1 text-sm text-blue-700 underline" href={`/repertorios/detalle?id=${encodeURIComponent(rep.id)}`}>
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            {rep.event_name}
          </Link>
          <p className="text-xs text-slate-500">Posición {Math.min(Math.max(pos, 1), Math.max(maxPos, 1))} de {maxPos}</p>
        </div>
        <div className="flex items-center gap-2">
          <Button type="button" variant="secondary" size="sm" onClick={() => go(pos - 1)} disabled={!hasPrev} aria-label="Himno anterior">
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Anterior</span>
          </Button>
          <Button type="button" variant="secondary" size="sm" onClick={() => go(pos + 1)} disabled={!hasNext} aria-label="Himno siguiente">
            <span className="hidden sm:inline">Siguiente</span>
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>
      </div>

      {!current ? (
        <Card className="p-4 text-amber-900 bg-amber-50 border-amber-200" role="status">Posición no encontrada en este repertorio.</Card>
      ) : !current.hymn ? (
        <Card className="space-y-2 p-4" role="status">
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-semibold">Himno faltante</h1>
            <ServiceLabelBadge label={current.service_label} />
          </div>
          <p className="text-slate-700">El himno de esta posición fue eliminado del catálogo.</p>
        </Card>
      ) : (
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <ServiceLabelBadge label={current.service_label} />
          </div>
          <HymnDisplay
            hymn={parsed ?? { number: current.hymn.number, title: current.hymn.title, key: current.hymn.key ?? "", lyrics: "", chords: [], segments: [], valid: true, issues: [] }}
            offset={offset}
            onUp={() => setOffset((v) => v + 1)}
            onDown={() => setOffset((v) => v - 1)}
            onReset={() => setOffset(0)}
          />
        </div>
      )}
    </div>
  );
}
