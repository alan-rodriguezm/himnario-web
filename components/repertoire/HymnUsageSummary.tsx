import type { HymnUsageSummary as Summary } from "@/lib/types";
import { Card } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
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
        <div className="overflow-x-auto rounded-md border border-border bg-card">
          <table className="min-w-full text-sm">
            <thead className="bg-muted text-left text-muted-foreground">
              <tr>
                <th className="px-3 py-2 font-medium">#</th>
                <th className="px-3 py-2 font-medium">Himno</th>
                <th className="px-3 py-2 font-medium">Usos</th>
              </tr>
            </thead>
            <tbody>
              {summary.rows.map((row) => (
                <tr key={row.hymn_id} className="border-t border-border">
                  <td className="px-3 py-2 font-mono text-muted-foreground">{row.number}</td>
                  <td className="px-3 py-2">{row.title}</td>
                  <td className="px-3 py-2">
                    <span className={cn(row.usage_count === 0 ? "text-muted-foreground" : "font-medium text-foreground")}>
                      {row.usage_count}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
