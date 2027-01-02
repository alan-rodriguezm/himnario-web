import { authenticateSuperAdminSession } from "@/lib/admin-auth";
import { checkRateLimit, getClientIp, rateLimitResponse } from "@/lib/rate-limit";
import { createAdminClient } from "@/lib/supabase/admin";
import type { UserDirectoryEntry } from "@/lib/types";

export const dynamic = "force-dynamic";

const MAX_LIMIT = 50;
const DEFAULT_LIMIT = 50;
const PAGE_SIZE = 100;
const MAX_PAGES = 50;

function normalize(value: string): string {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
}

function encodeCursor(offset: number): string {
  return Buffer.from(String(offset), "utf8").toString("base64url");
}

function decodeCursor(cursor: string): number | null {
  try {
    const value = Number(Buffer.from(cursor, "base64url").toString("utf8"));
    return Number.isInteger(value) && value >= 0 ? value : null;
  } catch {
    return null;
  }
}

type AuthUser = { id: string; email: string; created_at?: string };

async function listAllUsers(): Promise<AuthUser[]> {
  const admin = createAdminClient();
  const all: AuthUser[] = [];
  for (let page = 1; page <= MAX_PAGES; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: PAGE_SIZE });
    if (error) throw error;
    for (const user of data.users) {
      all.push({ id: user.id, email: user.email ?? "", created_at: user.created_at });
    }
    if (data.users.length < PAGE_SIZE) break;
  }
  return all;
}

export async function GET(request: Request): Promise<Response> {
  const rate = checkRateLimit(`admin-users-list:${getClientIp(request)}`);
  if (!rate.allowed) return rateLimitResponse(rate.retryAfterSeconds);

  // Solo superadministrador puede gestionar usuarios (FR-002/FR-005/FR-010).
  const auth = await authenticateSuperAdminSession();
  if (auth.status === "unauthenticated") {
    console.info(JSON.stringify({ event: "admin.users.list", actorId: null, targetId: null, status: 401 }));
    return Response.json({ error: "No autenticado." }, { status: 401 });
  }
  if (auth.status === "forbidden") {
    console.info(JSON.stringify({ event: "admin.users.list", actorId: auth.userId, targetId: null, status: 403 }));
    return Response.json({ error: "Se requieren privilegios de administrador." }, { status: 403 });
  }

  const url = new URL(request.url);
  const q = normalize(url.searchParams.get("q") ?? "");
  const rawLimit = Number(url.searchParams.get("limit") ?? "");
  const limit = Number.isInteger(rawLimit) && rawLimit > 0 ? Math.min(rawLimit, MAX_LIMIT) : DEFAULT_LIMIT;
  const cursorParam = url.searchParams.get("cursor");
  const offset = cursorParam ? decodeCursor(cursorParam) ?? 0 : 0;

  try {
    const admin = createAdminClient();
    const { data: adminRows, error: adminsError } = await admin
      .from("admins")
      .select("user_id, is_superadmin");
    if (adminsError) throw adminsError;
    const adminMap = new Map<string, boolean>(
      (adminRows ?? []).map((row) => [String(row.user_id), row.is_superadmin === true]),
    );

    const all = await listAllUsers();
    const filtered = q ? all.filter((user) => normalize(user.email).includes(q)) : all;
    const slice = filtered.slice(offset, offset + limit);
    const users: UserDirectoryEntry[] = slice.map((user) => ({
      id: user.id,
      email: user.email,
      createdAt: user.created_at ?? "",
      isAdmin: adminMap.has(user.id),
      isSuperAdmin: adminMap.get(user.id) === true,
    }));
    const nextOffset = offset + slice.length;
    const nextCursor = nextOffset < filtered.length ? encodeCursor(nextOffset) : null;

    console.info(JSON.stringify({ event: "admin.users.list", actorId: auth.session.userId, targetId: null, status: 200 }));
    return Response.json({ users, nextCursor });
  } catch (err) {
    // Diagnóstico server-only: mensajes de error de Supabase/Postgres, sin datos de usuario.
    const detail = err instanceof Error ? err.message.slice(0, 200) : "unknown";
    console.error(JSON.stringify({ event: "admin.users.list", actorId: auth.session.userId, targetId: null, status: 500, error: detail }));
    return Response.json({ error: "No se pudo completar la solicitud." }, { status: 500 });
  }
}
