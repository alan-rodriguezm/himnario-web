"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import HymnAdminPanel from "@/components/hymn-admin/HymnAdminPanel";
import { getSession, isAdmin } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/client";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Card } from "@/components/ui/card";

type Status = "loading" | "allowed" | "denied";

export default function AdminHymnsPage() {
  const [status, setStatus] = useState<Status>("loading");

  useEffect(() => {
    const supabase = createClient();

    const load = async () => {
      try {
        const session = await getSession();
        if (!session?.user) {
          setStatus("denied");
          return;
        }
        const allowed = await isAdmin();
        setStatus(allowed ? "allowed" : "denied");
      } catch {
        setStatus("denied");
      }
    };

    void load();
    const { data: sub } = supabase.auth.onAuthStateChange(() => {
      void load();
    });
    return () => {
      sub.subscription.unsubscribe();
    };
  }, []);

  if (status === "loading") {
    return <Card className="p-4 text-sm text-slate-600">Verificando permisos…</Card>;
  }

  if (status === "denied") {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-bold">Administrar himnos</h1>
        <Alert>
          <AlertTitle>Acceso restringido</AlertTitle>
          <AlertDescription>
            <p>Necesitas iniciar sesión con una cuenta de administrador para gestionar himnos.</p>
            <p className="mt-2">
              <Link className="text-blue-700 underline" href="/">Volver al himnario</Link>
            </p>
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold">Administrar himnos</h1>
        <p className="mt-1 text-sm text-slate-600">Crea, edita o elimina himnos del catálogo.</p>
      </div>
      <HymnAdminPanel />
    </div>
  );
}
