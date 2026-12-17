"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import RepertoireForm from "@/components/repertoire/RepertoireForm";
import { createRepertoire } from "@/lib/supabase/queries";
import { getSession, isAdmin } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/client";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Card } from "@/components/ui/card";
import Link from "next/link";

type Status = "loading" | "allowed" | "denied";

export default function NuevoRepertorioPage() {
  const router = useRouter();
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
      <h1 className="text-2xl font-bold">Nuevo repertorio</h1>
      <Alert>
        <AlertTitle>Acceso restringido</AlertTitle>
        <AlertDescription>
          <p>Necesitas iniciar sesión con una cuenta de administrador para crear repertorios.</p>
          <p className="mt-2"><Link className="text-blue-700 underline" href="/repertorios">Volver a repertorios</Link></p>
        </AlertDescription>
      </Alert>
    </div>
  );

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Nuevo repertorio</h1>
      <p className="text-sm text-slate-600">Completa los datos y selecciona al menos un himno.</p>
      <RepertoireForm
        submitLabel="Crear repertorio"
        onSubmit={async (input) => {
          const id = await createRepertoire(input);
          router.push(`/repertorios/detalle?id=${id}`);
        }}
      />
    </div>
  );
}
