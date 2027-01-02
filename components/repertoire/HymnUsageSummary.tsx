import type { HymnUsageSummary as Summary } from "@/lib/types";
import { Card } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { BookX } from "lucide-react";

export default function HymnUsageSummary({ summary }: { summary: Summary }) {
  return (
    <div className="flex flex-col gap-3">
      {summary.missing.usage_count > 0 && (
        <Card className="border-warning-border bg-warning p-3 text-sm text-warning-foreground">
          Himnos faltantes (eliminados del catálogo): usados en {summary.missing.usage_count} repertorio(s).
        </Card>
      )}

      {summary.rows.length === 0 ? (
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <BookX aria-hidden="true" />
            </EmptyMedia>
            <EmptyTitle>No hay himnos en el catálogo</EmptyTitle>
            <EmptyDescription>Importa el catálogo para ver estadísticas de uso.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <Card className="overflow-hidden">
          <Table>
            <TableCaption className="sr-only">
              Himnos ordenados por cantidad de repertorios donde se usaron
            </TableCaption>
            <TableHeader>
              <TableRow>
                <TableHead className="w-16">#</TableHead>
                <TableHead>Himno</TableHead>
                <TableHead className="text-right">Usos</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {summary.rows.map((row) => (
                <TableRow key={row.hymn_id}>
                  <TableCell className="font-mono text-muted-foreground">{row.number}</TableCell>
                  <TableCell>{row.title}</TableCell>
                  <TableCell
                    className={cn(
                      "text-right tabular-nums",
                      row.usage_count === 0 && "text-muted-foreground"
                    )}
                  >
                    {row.usage_count}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}
    </div>
  );
}
