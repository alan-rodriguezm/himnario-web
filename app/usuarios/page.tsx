"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import AdminUsersPanel from "@/components/repertoire/AdminUsersPanel";
import { getSession, isSuperAdmin } from "@/lib/supabase/auth";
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
        // Solo superadministrador puede gestionar usuarios (FR-002/FR-004).
        setStatus((await isSuperAdmin()) ? "allowed" : "denied");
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

  if (status === "loading") return <Card className="p-4 text-sm text-muted-foreground" role="status">Verificando permisos…</Card>;
  if (status === "denied") return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-bold">Usuarios</h1>
      <Alert>
        <AlertTitle>Acceso restringido</AlertTitle>
        <AlertDescription className="flex flex-col gap-2">
          <p>Necesitas iniciar sesión con una cuenta de superadministrador para gestionar usuarios.</p>
          <p><Link className="text-primary underline" href="/repertorios">Volver a repertorios</Link></p>
        </AlertDescription>
      </Alert>
    </div>
  );

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Usuarios</h1>
        <p className="text-sm text-muted-foreground">
          Lista de cuentas existentes. Solo se muestra el correo como dato de identificación.
        </p>
      </div>
      <AdminUsersPanel />
      <Link className="text-primary underline text-sm" href="/repertorios">← Volver a repertorios</Link>
    </div>
  );
}
