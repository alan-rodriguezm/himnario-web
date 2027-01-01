"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import HymnDisplay from "@/components/HymnDisplay";
import HymnStepControls from "@/components/HymnStepControls";
import ServiceLabelBadge from "@/components/repertoire/ServiceLabelBadge";
import { getRepertoireWithHymns } from "@/lib/supabase/queries";
import type { RepertoireWithHymns } from "@/lib/types";
import { parseCatalog } from "@/lib/parser";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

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

  if (loading) {
    return (
      <div className="flex flex-col gap-2" role="status" aria-label="Cargando himno">
        <Skeleton className="h-16 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }
  if (error) return (
    <Alert variant="destructive" role="alert">
      <AlertTitle>No se pudo cargar el repertorio</AlertTitle>
      <AlertDescription>{error}</AlertDescription>
    </Alert>
  );
  if (!rid || !rep) return (
    <Alert>
      <AlertTitle>Repertorio no encontrado</AlertTitle>
      <AlertDescription>
        <Link className="text-primary underline" href="/repertorios">Volver a repertorios</Link>
      </AlertDescription>
    </Alert>
  );

  const navigator = (
    <HymnStepControls
      onPrev={() => go(pos - 1)}
      onNext={() => go(pos + 1)}
      prevDisabled={!hasPrev}
      nextDisabled={!hasNext}
    />
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-col gap-1">
          <Link className="inline-flex items-center gap-1 text-sm text-primary underline" href={`/repertorios/detalle?id=${encodeURIComponent(rep.id)}`}>
            <ArrowLeft className="size-4" aria-hidden="true" />
            {rep.event_name}
          </Link>
          <Badge variant="secondary" className="w-fit">
            Posición {Math.min(Math.max(pos, 1), Math.max(maxPos, 1))} de {maxPos}
          </Badge>
        </div>
      </div>

      {!current ? (
        <Card className="border-warning-border bg-warning text-warning-foreground" role="status">
          <CardHeader className="gap-0 border-b border-warning-border pb-3">
            <header className="flex flex-wrap items-center justify-between gap-2">
              <h1 className="text-xl font-semibold">Posición no encontrada en este repertorio.</h1>
              {navigator}
            </header>
          </CardHeader>
          <CardContent>
            El repertorio tiene {maxPos} posición(es). Verifica el enlace o vuelve al detalle del repertorio.
          </CardContent>
        </Card>
      ) : !current.hymn ? (
        <Card role="status">
          <CardHeader className="gap-0 border-b pb-3">
            <header className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-semibold">Himno faltante</h1>
                <ServiceLabelBadge label={current.service_label} />
              </div>
              {navigator}
            </header>
          </CardHeader>
          <CardContent className="text-muted-foreground">
            El himno de esta posición fue eliminado del catálogo.
          </CardContent>
        </Card>
      ) : (
        <HymnDisplay
          hymn={parsed ?? { number: current.hymn.number, title: current.hymn.title, key: current.hymn.key ?? "", lyrics: "", chords: [], segments: [], valid: true, issues: [] }}
          offset={offset}
          onUp={() => setOffset((v) => v + 1)}
          onDown={() => setOffset((v) => v - 1)}
          onReset={() => setOffset(0)}
          navigator={navigator}
          titleBadge={<ServiceLabelBadge label={current.service_label} />}
        />
      )}
    </div>
  );
}
