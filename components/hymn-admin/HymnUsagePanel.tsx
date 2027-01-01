"use client";

import Link from "next/link";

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
      className="mt-3 rounded-md border border-slate-200 bg-slate-50 p-3 text-sm"
    >
      {loading && <p role="status">Cargando…</p>}

      {!loading && error && (
        <p role="alert" className="text-red-800">{error}</p>
      )}

      {!loading && !error && data && data.repertoires.length === 0 && (
        <p role="status">Este himno aún no se ha usado en repertorios.</p>
      )}

      {!loading && !error && data && data.repertoires.length > 0 && (
        <>
          <p className="font-medium">{data.usage_count} repertorio(s)</p>
          <ul className="mt-2 divide-y divide-slate-200 rounded-md border border-slate-200 bg-white" aria-label={`Repertorios donde se usó ${hymnLabel}`}>
            {data.repertoires.map((r) => (
              <li key={r.repertoire_id} className="flex flex-wrap items-center justify-between gap-2 p-2">
                <Link className="font-medium text-blue-800 underline-offset-2 hover:underline" href={`/repertorios/detalle?id=${encodeURIComponent(r.repertoire_id)}`}>
                  {r.event_name}
                </Link>
                <span className="text-slate-600">{fmtDate(r.event_date)}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
