"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

import { Card } from "@/components/ui/card";
import { getHymnUsageDetail } from "@/lib/supabase/queries";
import type { HymnUsageDetail } from "@/lib/types";

function fmtDate(date: string) {
  return new Date(date + "T00:00:00").toLocaleDateString("es-MX", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

export default function HymnUsagePanel({ hymnId, hymnLabel }: { hymnId: string; hymnLabel: string }) {
  const [data, setData] = useState<HymnUsageDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    void (async () => {
      try {
        const detail = await getHymnUsageDetail(hymnId);
        if (!cancelled) setData(detail);
      } catch (e) {
        console.error("[hymn-admin] uso de himnos:", e);
        if (!cancelled) setError("No se pudo cargar el uso de himnos. Intenta de nuevo.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [hymnId]);

  return (
    <Card className="p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-base font-semibold">Uso en repertorios</h3>
        <p className="text-sm text-slate-600">
          {loading ? "Cargando…" : `${data?.usage_count ?? 0} repertorio(s)`}
        </p>
      </div>
      <p className="mt-1 text-sm text-slate-600">
        Trazabilidad de <span className="font-medium">{hymnLabel}</span>.
      </p>

      {error && (
        <p className="mt-3 rounded-md border border-red-200 bg-red-50 p-2 text-sm text-red-800" role="alert">
          No se pudo cargar el uso: {error}
        </p>
      )}

      {!loading && !error && data && data.repertoires.length === 0 && (
        <p className="mt-3 text-sm text-slate-600" role="status">
          Este himno aún no se ha usado en repertorios.
        </p>
      )}

      {!loading && !error && data && data.repertoires.length > 0 && (
        <ul className="mt-3 divide-y divide-slate-200 rounded-md border border-slate-200" aria-label={`Repertorios donde se usó ${hymnLabel}`}>
          {data.repertoires.map((r) => (
            <li key={r.repertoire_id} className="flex flex-wrap items-center justify-between gap-2 p-2 text-sm">
              <Link className="font-medium text-blue-800 underline-offset-2 hover:underline" href={`/repertorios/detalle?id=${encodeURIComponent(r.repertoire_id)}`}>
                {r.event_name}
              </Link>
              <span className="text-slate-600">{fmtDate(r.event_date)}</span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
