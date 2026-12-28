"use client";

import { LogIn, LogOut } from "lucide-react";
import { useEffect, useState } from "react";
import { signInWithGoogle, signOut } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";

export default function AuthStatus() {
  const [email, setEmail] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const supabase = createClient();
    const load = async () => {
      try {
        const { data } = await supabase.auth.getSession();
        setEmail(data.session?.user?.email ?? null);
      } catch {
        setEmail(null);
      } finally {
        setLoading(false);
      }
    };
    void load();
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      setEmail(session?.user?.email ?? null);
      setLoading(false);
    });
    return () => {
      sub.subscription.unsubscribe();
    };
  }, []);

  if (loading) {
    return <div aria-label="Verificando sesión" className="h-9 w-9 animate-pulse rounded-md bg-white/10" />;
  }

  if (!email) {
    return (
      <Button
        size="icon"
        aria-label="Iniciar sesión"
        title="Iniciar sesión"
        className="h-9 w-9 shrink-0 bg-white text-slate-900 hover:bg-slate-200"
        onClick={() => void signInWithGoogle()}
      >
        <LogIn className="h-4 w-4" aria-hidden="true" />
      </Button>
    );
  }

  return (
    <Button
      size="icon"
      variant="outline"
      aria-label="Cerrar sesión"
      title={`Cerrar sesión (${email})`}
      className="h-9 w-9 shrink-0 border-slate-500 bg-transparent text-slate-100 hover:bg-white/10 hover:text-white"
      onClick={() =>
        void signOut().then(() => {
          window.location.assign("/");
        })
      }
    >
      <LogOut className="h-4 w-4" aria-hidden="true" />
    </Button>
  );
}
