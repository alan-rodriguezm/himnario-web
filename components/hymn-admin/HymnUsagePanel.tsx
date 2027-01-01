"use client";

import Link from "next/link";

import { Skeleton } from "@/components/ui/skeleton";
import type { HymnUsageDetail } from "@/lib/types";

function fmtDate(date: string) {
  return new Date(date + "T00:00:00").toLocaleDateString("es-MX", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

export default function HymnUsagePanel({
  open,
  loading,
  error,
  data,
  hymnLabel,
}: {
  open: boolean;
  loading: boolean;
  error: string | null;
  data: HymnUsageDetail | null;
  hymnLabel: string;
}) {
  return (
    <div
      id="hymn-usage-detail"
      hidden={!open}
      role="region"
      aria-label={`Uso en repertorios de ${hymnLabel}`}
      className="mt-3 rounded-md border border-border bg-muted/50 p-3 text-sm"
    >
      {loading && (
        <div className="flex flex-col gap-2" role="status" aria-label="Cargando uso">
          <Skeleton className="h-4 w-2/3" />
          <Skeleton className="h-10 w-full" />
        </div>
      )}

      {!loading && error && (
        <p role="alert" className="text-destructive">{error}</p>
      )}

      {!loading && !error && data && data.repertoires.length === 0 && (
        <p role="status">Este himno aún no se ha usado en repertorios.</p>
      )}

      {!loading && !error && data && data.repertoires.length > 0 && (
        <>
          <p className="font-medium">{data.usage_count} repertorio(s)</p>
          <ul className="mt-2 divide-y divide-border rounded-md border border-border bg-card" aria-label={`Repertorios donde se usó ${hymnLabel}`}>
            {data.repertoires.map((r) => (
              <li key={r.repertoire_id} className="flex flex-wrap items-center justify-between gap-2 p-2">
                <Link className="font-medium text-primary underline-offset-2 hover:underline" href={`/repertorios/detalle?id=${encodeURIComponent(r.repertoire_id)}`}>
                  {r.event_name}
                </Link>
                <span className="text-muted-foreground">{fmtDate(r.event_date)}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
