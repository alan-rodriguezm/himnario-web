"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import RepertoireForm from "@/components/repertoire/RepertoireForm";
import { createRepertoire } from "@/lib/supabase/queries";
import { isAdmin } from "@/lib/supabase/auth";
import { Card } from "@/components/ui/card";
import Link from "next/link";

export default function NuevoRepertorioPage() {
  const router = useRouter();
  const [admin, setAdmin] = useState<boolean | null>(null);

  useEffect(() => { void isAdmin().then(setAdmin); }, []);

  if (admin === null) return <Card className="p-4">Verificando permisos…</Card>;
  if (!admin) return (
    <Card className="p-4 space-y-2">
      <p className="text-slate-700">Necesitas iniciar sesión como administrador para crear repertorios.</p>
      <Link className="text-blue-700 underline" href="/repertorios">Volver a repertorios</Link>
    </Card>
  );

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Nuevo repertorio</h1>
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
