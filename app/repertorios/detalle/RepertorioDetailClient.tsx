"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import RepertoireForm from "@/components/repertoire/RepertoireForm";
import ServiceLabelBadge from "@/components/repertoire/ServiceLabelBadge";
import { getRepertoireWithHymns, updateRepertoire, deleteRepertoire } from "@/lib/supabase/queries";
import { isAdmin } from "@/lib/supabase/auth";
import type { RepertoireWithHymns } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

function fmt(date: string) {
  return new Date(date + "T00:00:00").toLocaleDateString("es-MX", { year: "numeric", month: "long", day: "numeric" });
}

export default function RepertorioDetailClient() {
  const searchParams = useSearchParams();
  const id = searchParams.get("id") ?? "";
  const router = useRouter();
  const [rep, setRep] = useState<RepertoireWithHymns | null>(null);
  const [loading, setLoading] = useState(true);
  const [admin, setAdmin] = useState(false);
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try { setRep(await getRepertoireWithHymns(id)); }
    catch (e) { setError(e instanceof Error ? e.message : String(e)); }
    finally { setLoading(false); }
  }, [id]);

  useEffect(() => {
    if (!id) { setLoading(false); return; }
    void load();
    void isAdmin().then(setAdmin);
  }, [id, load]);

  if (loading) return <Card className="p-4">Cargando…</Card>;
  if (error) return <Card className="p-4 text-red-700" role="alert">Error: {error}</Card>;
  if (!rep) return <Card className="p-4">Repertorio no encontrado. <Link className="text-blue-700 underline" href="/repertorios">Volver</Link></Card>;

  const onDelete = async () => {
    if (!confirm("¿Eliminar este repertorio? Esta acción no se puede deshacer.")) return;
    try {
      await deleteRepertoire(rep.id);
      router.push("/repertorios");
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">{rep.event_name}</h1>
          <p className="text-slate-700">{fmt(rep.event_date)}</p>
          <p className="text-xs text-slate-500">Creado: {new Date(rep.created_at).toLocaleString("es-MX")}</p>
          <p className="text-xs text-slate-500">Actualizado: {new Date(rep.updated_at).toLocaleString("es-MX")}</p>
        </div>
        {admin && !editing && (
          <div className="flex gap-2">
            <Button variant="secondary" onClick={() => setEditing(true)}>Editar</Button>
            <Button variant="destructive" onClick={() => void onDelete()}>Eliminar</Button>
          </div>
        )}
      </div>

      {editing ? (
        <div className="space-y-3">
          <h2 className="text-lg font-semibold">Editar repertorio</h2>
          <RepertoireForm
            submitLabel="Guardar cambios"
            initial={{
              event_name: rep.event_name,
              event_date: rep.event_date,
              items: rep.items.flatMap((i) => (i.hymn?.id ? [{ hymn_id: i.hymn.id, service_label: i.service_label ?? null }] : [])),
            }}
            onSubmit={async (input) => {
              await updateRepertoire(rep.id, input);
              setEditing(false);
              await load();
            }}
          />
          <Button variant="ghost" onClick={() => setEditing(false)}>Cancelar</Button>
        </div>
      ) : (
        <div className="space-y-2">
          <h2 className="text-lg font-semibold">Himnos</h2>
          <p className="text-sm text-slate-600">Toca un himno para ver los acordes.</p>
          <ol className="space-y-2">
            {rep.items.map((item, idx) => (
              <li key={`${rep.id}-${item.position}-${idx}`} className="rounded-md border border-slate-200 bg-white p-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-slate-500">{item.position}.</span>
                  {item.hymn ? (
                    <Link
                      className="font-medium text-blue-800 underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded-sm"
                      href={`/repertorios/detalle/himno?rid=${encodeURIComponent(rep.id)}&pos=${item.position}`}
                    >
                      {item.hymn.number}. {item.hymn.title}
                    </Link>
                  ) : (
                    <span className="font-medium text-amber-800">Himno faltante (eliminado del catálogo)</span>
                  )}
                  {item.hymn?.key ? <span className="text-sm text-slate-500">({item.hymn.key})</span> : null}
                  <ServiceLabelBadge label={item.service_label} />
                </div>
              </li>
            ))}
          </ol>
        </div>
      )}

      <Link className="text-blue-700 underline text-sm" href="/repertorios">← Volver a repertorios</Link>
    </div>
  );
}
