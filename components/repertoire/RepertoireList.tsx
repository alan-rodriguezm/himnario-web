"use client";

import Link from "next/link";
import type { Repertoire } from "@/lib/types";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { CalendarDays } from "lucide-react";

function fmt(date: string) {
  return new Date(date + "T00:00:00").toLocaleDateString("es-MX", { year: "numeric", month: "long", day: "numeric" });
}

function Section({ title, list }: { title: string; list: Repertoire[] }) {
  return (
    <div className="flex flex-col gap-2">
      <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">{title}</h2>
      {list.length === 0 ? <p className="text-sm text-muted-foreground">Ninguno.</p> : (
        <ul className="flex flex-col gap-2">
          {list.map((r) => (
            <li key={r.id}>
              <Link href={`/repertorios/detalle?id=${r.id}`} className="block rounded-md border border-border bg-card p-3 transition-colors hover:border-primary focus:outline-none focus:ring-2 focus:ring-primary">
                <div className="font-medium text-foreground">{r.event_name}</div>
                <div className="text-sm text-muted-foreground">{fmt(r.event_date)}</div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function RepertoireList({ items, loading }: { items: Repertoire[]; loading: boolean }) {
  if (loading) {
    return (
      <div className="flex flex-col gap-2" role="status" aria-label="Cargando repertorios">
        <Skeleton className="h-[4.25rem] w-full" />
        <Skeleton className="h-[4.25rem] w-full" />
        <Skeleton className="h-[4.25rem] w-full" />
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <Empty>
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <CalendarDays aria-hidden="true" />
          </EmptyMedia>
          <EmptyTitle>No hay repertorios guardados</EmptyTitle>
          <EmptyDescription>Crea un repertorio para programar los himnos de un evento.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  const today = new Date().toISOString().slice(0, 10);
  const upcoming = items.filter((r) => r.event_date >= today).sort((a,b)=>a.event_date.localeCompare(b.event_date));
  const past = items.filter((r) => r.event_date < today).sort((a,b)=>b.event_date.localeCompare(a.event_date));

  return (
    <div className="flex flex-col gap-6">
      <Section title="Próximos" list={upcoming} />
      <Section title="Pasados" list={past} />
    </div>
  );
}
