"use client";

import { useEffect, useState } from "react";
import { signInWithGoogle, signOut, getUser, isAdmin, isSuperAdmin } from "@/lib/supabase/auth";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export default function AuthBar() {
  const [email, setEmail] = useState<string | null>(null);
  const [admin, setAdmin] = useState(false);
  const [superAdmin, setSuperAdmin] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const user = await getUser();
      setEmail(user?.email ?? null);
      if (user) {
        const [adminOk, superOk] = await Promise.all([isAdmin(), isSuperAdmin()]);
        setAdmin(adminOk);
        setSuperAdmin(superOk);
      } else {
        setAdmin(false);
        setSuperAdmin(false);
      }
      setLoading(false);
    })();
  }, []);

  const roleBadge = superAdmin ? (
    <Badge className="ml-2 bg-success text-success-foreground">superadmin</Badge>
  ) : admin ? (
    <Badge variant="secondary" className="ml-2">admin de contenido</Badge>
  ) : (
    <span className="ml-2 text-xs text-muted-foreground">(sin permisos de edición)</span>
  );

  return (
    <div className="flex items-center justify-between gap-3 rounded-md border border-border bg-card px-3 py-2">
      <div className="text-sm text-foreground">
        {loading ? "Verificando sesión…" : email ? (
          <span>
            {email} {roleBadge}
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
