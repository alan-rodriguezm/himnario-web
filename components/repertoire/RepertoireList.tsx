"use client";

import Link from "next/link";
import type { Repertoire } from "@/lib/types";
import { Card } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CalendarDays } from "lucide-react";

function fmt(date: string) {
  return new Date(date + "T00:00:00").toLocaleDateString("es-MX", { year: "numeric", month: "long", day: "numeric" });
}

function RepertoireTable({ items, caption }: { items: Repertoire[]; caption: string }) {
  if (items.length === 0) {
    return (
      <Empty>
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <CalendarDays aria-hidden="true" />
          </EmptyMedia>
          <EmptyTitle>Sin repertorios</EmptyTitle>
          <EmptyDescription>No hay repertorios en esta sección.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  return (
    <Card className="overflow-hidden">
      <Table>
        <TableCaption className="sr-only">{caption}</TableCaption>
        <TableHeader>
          <TableRow>
            <TableHead>Descripción</TableHead>
            <TableHead>Fecha del evento</TableHead>
            <TableHead className="text-right">Himnos</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((r) => (
            <TableRow key={r.id}>
              <TableCell>
                <Link
                  href={`/repertorios/detalle?id=${r.id}`}
                  className="rounded-sm font-medium text-primary underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  {r.event_name}
                </Link>
              </TableCell>
              <TableCell className="text-muted-foreground">{fmt(r.event_date)}</TableCell>
              <TableCell className="text-right tabular-nums">{r.hymns_count ?? 0}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Card>
  );
}

function RepertoireSkeleton() {
  return (
    <div className="flex flex-col gap-2" role="status" aria-label="Cargando repertorios">
      <Skeleton className="h-14 w-full" />
      <Skeleton className="h-14 w-full" />
      <Skeleton className="h-14 w-full" />
    </div>
  );
}

export default function RepertoireList({ items, loading }: { items: Repertoire[]; loading: boolean }) {
  if (loading) return <RepertoireSkeleton />;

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
    <Tabs defaultValue="proximos">
      <TabsList>
        <TabsTrigger value="proximos">Próximos ({upcoming.length})</TabsTrigger>
        <TabsTrigger value="pasados">Pasados ({past.length})</TabsTrigger>
      </TabsList>
      <TabsContent value="proximos">
        <RepertoireTable items={upcoming} caption="Próximos repertorios ordenados por fecha" />
      </TabsContent>
      <TabsContent value="pasados">
        <RepertoireTable items={past} caption="Repertorios pasados ordenados por fecha" />
      </TabsContent>
    </Tabs>
  );
}
