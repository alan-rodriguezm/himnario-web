"use client";

import { LogOut, UserRound } from "lucide-react";
import { useEffect, useState } from "react";
import { getSession, signInWithGoogle, signOut } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/client";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

export default function AuthStatus() {
  const [email, setEmail] = useState<string | null>(null);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const supabase = createClient();
    const load = async () => {
      try {
        const session = await getSession();
        setEmail(session?.user.email ?? null);
        setAvatarUrl(session?.user.user_metadata?.avatar_url ?? null);
      } catch {
        setEmail(null);
        setAvatarUrl(null);
      } finally {
        setLoading(false);
      }
    };
    void load();
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      setEmail(session?.user.email ?? null);
      setAvatarUrl(session?.user.user_metadata?.avatar_url ?? null);
      setLoading(false);
    });
    return () => {
      sub.subscription.unsubscribe();
    };
  }, []);

  if (loading) {
    return <Skeleton role="status" aria-label="Verificando sesión" className="size-9 shrink-0 rounded-full bg-header-foreground/20" />;
  }

  if (!email) {
    return (
      <Button
        size="icon"
        aria-label="Iniciar sesión"
        title="Iniciar sesión"
        className="size-9 shrink-0 bg-header-foreground text-header hover:bg-header-foreground/80 hover:text-header"
        onClick={() => void signInWithGoogle()}
      >
        <UserRound aria-hidden="true" />
      </Button>
    );
  }

  const initial = email.charAt(0).toUpperCase();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label="Menú de sesión"
          title={`Sesión: ${email}`}
          className="rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-header-foreground focus-visible:ring-offset-2 focus-visible:ring-offset-header"
        >
          <Avatar className="size-9 border border-header-foreground/40">
            {avatarUrl ? <AvatarImage src={avatarUrl} alt={`Foto de ${email}`} /> : null}
            <AvatarFallback className="bg-header-foreground text-sm font-medium text-header">
              {initial}
            </AvatarFallback>
          </Avatar>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-56">
        <DropdownMenuLabel className="truncate font-normal">{email}</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuItem
            onClick={() =>
              void signOut().then(() => {
                window.location.assign("/");
              })
            }
          >
            <LogOut aria-hidden="true" />
            Cerrar sesión
          </DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
