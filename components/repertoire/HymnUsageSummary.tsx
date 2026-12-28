import type { HymnUsageSummary as Summary } from "@/lib/types";
import { Card } from "@/components/ui/card";

export default function HymnUsageSummary({ summary }: { summary: Summary }) {
  return (
    <div className="space-y-3">
      {summary.missing.usage_count > 0 && (
        <Card className="border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          Himnos faltantes (eliminados del catálogo): usados en {summary.missing.usage_count} repertorio(s).
        </Card>
      )}

      {summary.rows.length === 0 ? (
        <Card className="p-4 text-sm text-slate-600">No hay himnos en el catálogo.</Card>
      ) : (
        <div className="overflow-x-auto rounded-md border border-slate-200 bg-white">
          <table className="min-w-full text-sm">
            <thead className="bg-slate-50 text-left text-slate-700">
              <tr>
                <th className="px-3 py-2 font-medium">#</th>
                <th className="px-3 py-2 font-medium">Himno</th>
                <th className="px-3 py-2 font-medium">Usos</th>
              </tr>
            </thead>
            <tbody>
              {summary.rows.map((row) => (
                <tr key={row.hymn_id} className="border-t border-slate-200">
                  <td className="px-3 py-2 font-mono text-slate-500">{row.number}</td>
                  <td className="px-3 py-2">{row.title}</td>
                  <td className="px-3 py-2">
                    <span className={row.usage_count === 0 ? "text-slate-500" : "font-medium text-slate-900"}>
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
