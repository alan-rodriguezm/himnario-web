"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function AuthCallbackPage() {
  const router = useRouter();
  const [msg, setMsg] = useState("Completando inicio de sesión…");

  useEffect(() => {
    const supabase = createClient();
    (async () => {
      const url = new URL(window.location.href);
      const code = url.searchParams.get("code");
      const errorDesc = url.searchParams.get("error_description") || url.searchParams.get("error");
      if (errorDesc) {
        setMsg(`No se pudo iniciar sesión: ${errorDesc}`);
        return;
      }
      if (code) {
        const { error } = await supabase.auth.exchangeCodeForSession(code);
        if (error) {
          // Common PKCE mismatch: stale verifier after tab close/clear. Restart flow.
          if (error.message.toLowerCase().includes("code verifier")) {
            setMsg("Sesión de inicio inválida o expirada. Redirigiendo para iniciar de nuevo…");
            await supabase.auth.signOut({ scope: "local" });
            setTimeout(() => router.replace("/repertorios"), 1200);
            return;
          }
          setMsg(`No se pudo iniciar sesión: ${error.message}`);
          return;
        }
      } else {
        const { data } = await supabase.auth.getSession();
        if (!data.session) {
          setMsg("No se encontró sesión. Vuelve a intentar iniciar sesión.");
          return;
        }
      }
      router.replace("/repertorios");
    })();
  }, [router]);

  return <p className="p-4 text-foreground" role="status">{msg}</p>;
}
