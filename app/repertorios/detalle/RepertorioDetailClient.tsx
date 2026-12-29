"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Check, Copy } from "lucide-react";
import RepertoireForm from "@/components/repertoire/RepertoireForm";
import ServiceLabelBadge from "@/components/repertoire/ServiceLabelBadge";
import { getRepertoireWithHymns, updateRepertoire, deleteRepertoire } from "@/lib/supabase/queries";
import { isAdmin } from "@/lib/supabase/auth";
import type { RepertoireWithHymns, ServiceLabel } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

function fmt(date: string) {
  return new Date(date + "T00:00:00").toLocaleDateString("es-MX", { year: "numeric", month: "long", day: "numeric" });
}

function fmtDay(date: string) {
  const text = new Date(date + "T00:00:00").toLocaleDateString("es-MX", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
  return text.charAt(0).toUpperCase() + text.slice(1);
}

const LABEL_TEXT: Record<ServiceLabel, string> = {
  santa_cena: "Santa Cena",
  ofrenda: "Of",
  final: "Final",
};

function formatRepertoireForCopy(rep: RepertoireWithHymns): string {
  const lines: string[] = [rep.event_name.toUpperCase(), fmtDay(rep.event_date), ""];

  for (let i = 0; i < rep.items.length; i++) {
    const item = rep.items[i];
    const prevLabel = i > 0 ? rep.items[i - 1]?.service_label ?? null : null;
    const label = item.service_label ?? null;

    if (label && label !== prevLabel) {
      if (lines[lines.length - 1] !== "") lines.push("");
      lines.push(LABEL_TEXT[label]);
    } else if (!label && prevLabel) {
      lines.push("");
    }

    if (item.hymn) {
      const key = item.hymn.key?.trim();
      const suffix = key ? `. ${key.toUpperCase()}` : "";
      lines.push(`${item.hymn.number}. ${item.hymn.title}${suffix}`);
    } else {
      lines.push(`${item.position}. (Himno faltante)`);
    }
  }

  return lines.join("\n").trimEnd();
}

async function copyText(text: string): Promise<void> {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const ta = document.createElement("textarea");
  ta.value = text;
  ta.style.position = "fixed";
  ta.style.opacity = "0";
  document.body.appendChild(ta);
  ta.select();
  document.execCommand("copy");
  document.body.removeChild(ta);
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
  const [copied, setCopied] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try { setRep(await getRepertoireWithHymns(id)); }
    catch (e) {
      // Detalle solo en consola de desarrollo; al usuario mensaje seguro.
      console.error("[repertorio-detalle] carga:", e);
      setError("No se pudo cargar el repertorio. Intenta de nuevo.");
    }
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
      console.error("[repertorio-detalle] eliminación:", e);
      setError("No se pudo eliminar el repertorio. Intenta de nuevo.");
    }
  };

  const onCopy = async () => {
    try {
      await copyText(formatRepertoireForCopy(rep));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("No se pudo copiar el repertorio.");
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">{rep.event_name}</h1>
          <p className="text-slate-700">{fmt(rep.event_date)}</p>
          <p className="text-xs text-slate-500">Creado: {new Date(rep.created_at).toLocaleString("es-MX")}</p>
          <p className="text-xs text-slate-500">Actualizado: {new Date(rep.updated_at).toLocaleString("es-MX")}</p>
        </div>
        {admin && (
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => void onCopy()} className="gap-1.5">
              {copied ? <Check className="h-4 w-4" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
              {copied ? "Copiado" : "Copiar"}
            </Button>
            {!editing && (
              <>
                <Button variant="secondary" onClick={() => setEditing(true)}>Editar</Button>
                <Button variant="destructive" onClick={() => void onDelete()}>Eliminar</Button>
              </>
            )}
          </div>
        )}
      </div>

      {editing ? (
        <div className="space-y-3">
          <h2 className="text-lg font-semibold">Editar repertorio</h2>
          <RepertoireForm
            key={rep.updated_at}
            submitLabel="Guardar cambios"
            repertoireId={rep.id}
            initial={{
              event_name: rep.event_name,
              event_date: rep.event_date,
              updatedAt: rep.updated_at,
              items: rep.items.map((i) => ({
                hymn_id: i.hymn?.id ?? i.hymn_id ?? `missing-${i.position}`,
                service_label: i.service_label ?? null,
              })),
            }}
            onSubmit={async (input, expectedUpdatedAt) => {
              await updateRepertoire(rep.id, input, expectedUpdatedAt);
              setEditing(false);
              await load();
            }}
            onCancel={() => setEditing(false)}
            onReload={() => load()}
          />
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
