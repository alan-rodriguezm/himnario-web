"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import RepertoireList from "@/components/repertoire/RepertoireList";
import { listRepertoires } from "@/lib/supabase/queries";
import { isAdmin } from "@/lib/supabase/auth";
import type { Repertoire } from "@/lib/types";
import { Button } from "@/components/ui/button";

export default function RepertoriosPage() {
  const [items, setItems] = useState<Repertoire[]>([]);
  const [loading, setLoading] = useState(true);
  const [admin, setAdmin] = useState(false);
  const [q, setQ] = useState("");

  useEffect(() => {
    void (async () => {
      try {
        setItems(await listRepertoires());
      } finally {
        setLoading(false);
      }
    })();
    void isAdmin().then(setAdmin);
  }, []);

  const filtered = items.filter((r) => {
    const s = q.trim().toLowerCase();
    if (!s) return true;
    return r.event_name.toLowerCase().includes(s) || r.event_date.includes(s);
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Repertorios</h1>
        {admin && <Button asChild><Link href="/repertorios/nuevo">Nuevo repertorio</Link></Button>}
      </div>
      <div>
        <label className="block text-sm font-medium text-slate-700" htmlFor="q">Buscar por nombre o fecha</label>
        <input id="q" className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ej. domingo, 2026-03" />
      </div>
      <RepertoireList items={filtered} loading={loading} />
    </div>
  );
}
