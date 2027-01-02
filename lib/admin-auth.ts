import { cookies } from "next/headers";
import { createClient } from "@/utils/supabase/server";

export type AdminSession = { userId: string };

export type AdminAuthResult =
  | { status: "ok"; session: AdminSession }
  | { status: "unauthenticated" }
  | { status: "forbidden"; userId: string };

async function getAuthenticatedUserId(): Promise<string | null> {
  if (typeof window !== "undefined") return null;
  const supabase = createClient(await cookies());
  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError || !userData.user) return null;
  return userData.user.id;
}

/** Autoriza administrador de contenido (cualquier fila en public.admins, incluye superadmin). */
export async function authenticateAdminSession(): Promise<AdminAuthResult> {
  const userId = await getAuthenticatedUserId();
  if (!userId) return { status: "unauthenticated" };
  const supabase = createClient(await cookies());
  const { data, error } = await supabase
    .from("admins")
    .select("user_id")
    .eq("user_id", userId)
    .maybeSingle();
  if (error || !data) return { status: "forbidden", userId };
  return { status: "ok", session: { userId } };
}

/** Autoriza únicamente superadministrador (public.admins.is_superadmin = true). */
export async function authenticateSuperAdminSession(): Promise<AdminAuthResult> {
  const userId = await getAuthenticatedUserId();
  if (!userId) return { status: "unauthenticated" };
  const supabase = createClient(await cookies());
  const { data, error } = await supabase
    .from("admins")
    .select("user_id, is_superadmin")
    .eq("user_id", userId)
    .maybeSingle();
  if (error || !data || data.is_superadmin !== true) return { status: "forbidden", userId };
  return { status: "ok", session: { userId } };
}

export async function requireAdminSession(): Promise<AdminSession | null> {
  const result = await authenticateAdminSession();
  return result.status === "ok" ? result.session : null;
}
