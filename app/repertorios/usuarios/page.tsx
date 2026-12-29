"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import AdminUsersPanel from "@/components/repertoire/AdminUsersPanel";
import { getSession, isAdmin } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/client";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Card } from "@/components/ui/card";

type Status = "loading" | "allowed" | "denied";

export default function UsuariosPage() {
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
        setStatus((await isAdmin()) ? "allowed" : "denied");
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

  if (status === "loading") return <Card className="p-4 text-sm text-slate-600">Verificando permisos…</Card>;
  if (status === "denied") return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Usuarios</h1>
      <Alert>
        <AlertTitle>Acceso restringido</AlertTitle>
        <AlertDescription>
          <p>Necesitas iniciar sesión con una cuenta de administrador para gestionar usuarios.</p>
          <p className="mt-2"><Link className="text-blue-700 underline" href="/repertorios">Volver a repertorios</Link></p>
        </AlertDescription>
      </Alert>
    </div>
  );

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Usuarios</h1>
        <p className="text-sm text-slate-600">
          Lista de cuentas existentes. Solo se muestra el correo como dato de identificación.
        </p>
      </div>
      <AdminUsersPanel />
      <Link className="text-blue-700 underline text-sm" href="/repertorios">← Volver a repertorios</Link>
    </div>
  );
}
