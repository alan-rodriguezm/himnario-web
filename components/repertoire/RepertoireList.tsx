"use client";

import Link from "next/link";
import type { Repertoire } from "@/lib/types";
import { Card } from "@/components/ui/card";

function fmt(date: string) {
  return new Date(date + "T00:00:00").toLocaleDateString("es-MX", { year: "numeric", month: "long", day: "numeric" });
}

function Section({ title, list }: { title: string; list: Repertoire[] }) {
  return (
    <div className="space-y-2">
      <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">{title}</h2>
      {list.length === 0 ? <p className="text-sm text-slate-500">Ninguno.</p> : (
        <ul className="space-y-2">
          {list.map((r) => (
            <li key={r.id}>
              <Link href={`/repertorios/detalle?id=${r.id}`} className="block rounded-md border border-slate-200 bg-white p-3 hover:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-600">
                <div className="font-medium text-slate-900">{r.event_name}</div>
                <div className="text-sm text-slate-600">{fmt(r.event_date)}</div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function RepertoireList({ items, loading }: { items: Repertoire[]; loading: boolean }) {
  if (loading) return <Card className="p-4 text-slate-600">Cargando repertorios…</Card>;
  if (items.length === 0) return <Card className="p-4 text-slate-600">No hay repertorios guardados.</Card>;

  const today = new Date().toISOString().slice(0, 10);
  const upcoming = items.filter((r) => r.event_date >= today).sort((a,b)=>a.event_date.localeCompare(b.event_date));
  const past = items.filter((r) => r.event_date < today).sort((a,b)=>b.event_date.localeCompare(a.event_date));

  return (
    <div className="space-y-6">
      <Section title="Próximos" list={upcoming} />
      <Section title="Pasados" list={past} />
    </div>
  );
}
