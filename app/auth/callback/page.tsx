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
      const { error } = await supabase.auth.exchangeCodeForSession(window.location.href);
      if (error) {
        // If no code (implicit flow) the session may already be set.
        const { data } = await supabase.auth.getSession();
        if (!data.session) {
          setMsg(`No se pudo iniciar sesión: ${error.message}`);
          return;
        }
      }
      router.replace("/repertorios");
    })();
  }, [router]);

  return <p className="p-4 text-slate-700">{msg}</p>;
}
