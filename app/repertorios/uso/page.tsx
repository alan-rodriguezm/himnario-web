"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Card } from "@/components/ui/card";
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

  if (admin === null) return <Card className="p-4 text-sm text-slate-600">Verificando permisos…</Card>;

  if (!admin) {
    return (
      <Alert>
        <AlertTitle>Acceso restringido</AlertTitle>
        <AlertDescription>
          <p>Necesitas una cuenta de administrador para ver estadísticas de uso.</p>
          <p className="mt-2"><Link className="text-blue-700 underline" href="/repertorios">Volver a repertorios</Link></p>
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Uso de himnos</h1>
          <p className="text-sm text-slate-600">Himnos ordenados por cantidad de repertorios donde se usaron.</p>
        </div>
        <Link className="text-sm text-blue-700 underline" href="/repertorios">← Volver a repertorios</Link>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertTitle>No se pudo cargar el resumen</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {!error && !data && <Card className="p-4 text-sm text-slate-600">Cargando…</Card>}
      {data && <HymnUsageSummary summary={data} />}
    </div>
  );
}
