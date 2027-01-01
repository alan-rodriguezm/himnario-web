"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Card } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import HymnUsageChart from "@/components/repertoire/HymnUsageChart";
import HymnUsageSummary from "@/components/repertoire/HymnUsageSummary";
import { isAdmin } from "@/lib/supabase/auth";
import { getHymnUsageSummary } from "@/lib/supabase/queries";
import type { HymnUsageSummary as Summary } from "@/lib/types";

export default function RepertorioUsoPage() {
  const [admin, setAdmin] = useState<boolean | null>(null);
  const [data, setData] = useState<Summary | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      const ok = await isAdmin().catch(() => false);
      setAdmin(ok);
      if (!ok) return;
      try {
        setData(await getHymnUsageSummary());
      } catch (e) {
        console.error("[uso-himnos] carga:", e);
        setError("No se pudo cargar el uso de himnos. Intenta de nuevo.");
      }
    })();
  }, []);

  if (admin === null) return <Card className="p-4 text-sm text-muted-foreground" role="status">Verificando permisos…</Card>;

  if (!admin) {
    return (
      <Alert>
        <AlertTitle>Acceso restringido</AlertTitle>
        <AlertDescription className="flex flex-col gap-2">
          <p>Necesitas una cuenta de administrador para ver estadísticas de uso.</p>
          <p><Link className="text-primary underline" href="/repertorios">Volver a repertorios</Link></p>
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Uso de himnos</h1>
            <p className="text-sm text-muted-foreground">Himnos ordenados por cantidad de repertorios donde se usaron.</p>
          </div>
          <Link className="text-sm text-primary underline" href="/repertorios">← Volver a repertorios</Link>
        </div>
        <Separator className="mt-3" />
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertTitle>No se pudo cargar el resumen</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {!error && !data && (
        <div className="flex flex-col gap-2" role="status" aria-label="Cargando resumen">
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-16 w-full" />
        </div>
      )}
      {data && (
        <div className="flex flex-col gap-4">
          <HymnUsageChart rows={data.rows} />
          <HymnUsageSummary summary={data} />
        </div>
      )}
    </div>
  );
}
