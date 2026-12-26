"use client";

import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { signInWithGoogle, signOut } from "@/lib/supabase/auth";
import { Button } from "@/components/ui/button";

function formatRemaining(ms: number): string {
  if (ms <= 0) return "expirada";
  const total = Math.floor(ms / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
}

export default function AuthStatus() {
  const [name, setName] = useState<string | null>(null);
  const [email, setEmail] = useState<string | null>(null);
  const [expiresAt, setExpiresAt] = useState<number | null>(null);
  const [now, setNow] = useState(Date.now());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const supabase = createClient();
    const load = async () => {
      try {
        const { data } = await supabase.auth.getSession();
        const session = data.session;
        const user = session?.user ?? null;
        const meta = (user?.user_metadata ?? {}) as Record<string, unknown>;
        const displayName =
          (typeof meta.full_name === "string" && meta.full_name) ||
          (typeof meta.name === "string" && meta.name) ||
          user?.email ||
          null;
        setName(displayName);
        setEmail(user?.email ?? null);
        setExpiresAt(session?.expires_at ? session.expires_at * 1000 : null);
      } catch {
        setName(null);
        setEmail(null);
        setExpiresAt(null);
      } finally {
        setLoading(false);
      }
    };
    void load();
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      const user = session?.user ?? null;
      const meta = (user?.user_metadata ?? {}) as Record<string, unknown>;
      const displayName =
        (typeof meta.full_name === "string" && meta.full_name) ||
        (typeof meta.name === "string" && meta.name) ||
        user?.email ||
        null;
      setName(displayName);
      setEmail(user?.email ?? null);
      setExpiresAt(session?.expires_at ? session.expires_at * 1000 : null);
      setLoading(false);
    });
    return () => {
      sub.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!expiresAt) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [expiresAt]);

  const remaining = useMemo(() => (expiresAt ? formatRemaining(expiresAt - now) : null), [expiresAt, now]);

  if (loading) {
    return <div className="text-xs text-slate-300">Verificando sesión…</div>;
  }

  if (!email) {
    return (
      <Button
        size="sm"
        className="bg-white text-slate-900 hover:bg-slate-200"
        onClick={() => void signInWithGoogle()}
      >
        Iniciar sesión
      </Button>
    );
  }

  return (
    <div className="flex items-center gap-2 text-right">
      <div className="leading-tight">
        <div className="text-sm font-medium text-white">{name}</div>
        <div className="text-xs text-slate-300">Sesión: {remaining ?? "—"}</div>
      </div>
      <Button
        size="sm"
        variant="outline"
        className="border-slate-500 bg-transparent text-slate-100 hover:bg-white/10 hover:text-white"
        onClick={() =>
          void signOut().then(() => {
            window.location.assign("/");
          })
        }
      >
        Cerrar sesión
      </Button>
    </div>
  );
}
