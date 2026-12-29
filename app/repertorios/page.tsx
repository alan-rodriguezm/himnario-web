"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import RepertoireList from "@/components/repertoire/RepertoireList";
import { listRepertoires } from "@/lib/supabase/queries";
import { isAdmin } from "@/lib/supabase/auth";
import type { Repertoire } from "@/lib/types";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

export default function RepertoriosPage() {
  const [items, setItems] = useState<Repertoire[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [admin, setAdmin] = useState(false);
  const [q, setQ] = useState("");

  useEffect(() => {
    void (async () => {
      try {
        setItems(await listRepertoires());
      } catch (err) {
        console.error("[repertorios] carga:", err);
        setError("No se pudieron cargar los repertorios. Intenta de nuevo.");
      } finally {
        setLoading(false);
      }
    })();
    void isAdmin().then(setAdmin).catch(() => setAdmin(false));
  }, []);

  const filtered = items.filter((r) => {
    const s = q.trim().toLowerCase();
    if (!s) return true;
    return r.event_name.toLowerCase().includes(s) || r.event_date.includes(s);
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Repertorios</h1>
          <p className="text-sm text-slate-600">Programa de himnos por evento</p>
        </div>
        {admin && (
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" asChild>
              <Link href="/repertorios/uso">Uso de himnos</Link>
            </Button>
            <Button variant="outline" asChild>
              <Link href="/repertorios/usuarios">Usuarios</Link>
            </Button>
            <Button asChild>
              <Link href="/repertorios/nuevo">Nuevo repertorio</Link>
            </Button>
          </div>
        )}
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertTitle>No se pudieron cargar los repertorios</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <Card className="p-4">
        <label className="mb-2 block text-sm font-medium text-slate-700" htmlFor="q">
          Buscar por nombre o fecha
        </label>
        <Input
          id="q"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Ej. domingo, 2026-03"
          autoComplete="off"
        />
      </Card>

      <RepertoireList items={filtered} loading={loading} />
    </div>
  );
}
