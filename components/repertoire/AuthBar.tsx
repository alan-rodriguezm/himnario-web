"use client";

import { useEffect, useState } from "react";
import { signInWithGoogle, signOut, getUser, isAdmin } from "@/lib/supabase/auth";
import { Button } from "@/components/ui/button";

export default function AuthBar() {
  const [email, setEmail] = useState<string | null>(null);
  const [admin, setAdmin] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const user = await getUser();
      setEmail(user?.email ?? null);
      setAdmin(user ? await isAdmin() : false);
      setLoading(false);
    })();
  }, []);

  return (
    <div className="flex items-center justify-between gap-3 rounded-md border border-slate-200 bg-white px-3 py-2">
      <div className="text-sm text-slate-700">
        {loading ? "Verificando sesión…" : email ? (
          <span>
            {email} {admin ? <span className="ml-2 rounded bg-green-100 px-2 py-0.5 text-xs text-green-800">admin</span> : <span className="ml-2 text-xs text-slate-500">(sin permisos de edición)</span>}
          </span>
        ) : (
          <span>No has iniciado sesión.</span>
        )}
      </div>
      <div>
        {email ? (
          <Button variant="outline" onClick={() => void signOut().then(() => location.reload())}>Cerrar sesión</Button>
        ) : (
          <Button onClick={() => void signInWithGoogle()}>Iniciar sesión con Google</Button>
        )}
      </div>
    </div>
  );
}
