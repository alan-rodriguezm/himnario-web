import { cookies } from "next/headers";
import { createClient } from "@/utils/supabase/server";

export type AdminSession = { userId: string };

export type AdminAuthResult =
  | { status: "ok"; session: AdminSession }
  | { status: "unauthenticated" }
  | { status: "forbidden"; userId: string };

export async function authenticateAdminSession(): Promise<AdminAuthResult> {
  if (typeof window !== "undefined") return { status: "unauthenticated" };
  const supabase = createClient(await cookies());
  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError || !userData.user) return { status: "unauthenticated" };
  const { data, error } = await supabase
    .from("admins")
    .select("user_id")
    .eq("user_id", userData.user.id)
    .maybeSingle();
  if (error || !data) return { status: "forbidden", userId: userData.user.id };
  return { status: "ok", session: { userId: userData.user.id } };
}

export async function requireAdminSession(): Promise<AdminSession | null> {
  const result = await authenticateAdminSession();
  return result.status === "ok" ? result.session : null;
}
