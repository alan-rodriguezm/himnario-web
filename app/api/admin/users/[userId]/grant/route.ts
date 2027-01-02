import { authenticateSuperAdminSession } from "@/lib/admin-auth";
import { checkRateLimit, getClientIp, rateLimitResponse } from "@/lib/rate-limit";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function POST(request: Request, context: { params: Promise<{ userId: string }> }): Promise<Response> {
  const rate = checkRateLimit(`admin-users-grant:${getClientIp(request)}`);
  if (!rate.allowed) return rateLimitResponse(rate.retryAfterSeconds);

  // Next 15+: params es asíncrono.
  const { userId } = await context.params;
  if (!UUID_RE.test(userId)) {
    return Response.json({ error: "Identificador de usuario inválido." }, { status: 400 });
  }

  // Solo superadministrador puede otorgar privilegios (FR-002/FR-005/FR-010).
  const auth = await authenticateSuperAdminSession();
  if (auth.status === "unauthenticated") {
    console.info(JSON.stringify({ event: "admin.users.grant", actorId: null, targetId: userId, status: 401 }));
    return Response.json({ error: "No autenticado." }, { status: 401 });
  }
  if (auth.status === "forbidden") {
    console.info(JSON.stringify({ event: "admin.users.grant", actorId: auth.userId, targetId: userId, status: 403 }));
    return Response.json({ error: "Se requieren privilegios de administrador." }, { status: 403 });
  }

  try {
    const admin = createAdminClient();
    const { data: userData, error: userError } = await admin.auth.admin.getUserById(userId);
    if (userError || !userData.user) {
      console.info(JSON.stringify({ event: "admin.users.grant", actorId: auth.session.userId, targetId: userId, status: 404 }));
      return Response.json({ error: "El usuario no existe." }, { status: 404 });
    }
    const email = userData.user.email;
    if (!email) {
      console.info(JSON.stringify({ event: "admin.users.grant", actorId: auth.session.userId, targetId: userId, status: 400 }));
      return Response.json({ error: "El usuario no tiene un correo electrónico registrado." }, { status: 400 });
    }

    const { data: existing, error: existingError } = await admin
      .from("admins")
      .select("user_id, is_superadmin")
      .eq("user_id", userId)
      .maybeSingle();
    if (existingError) throw existingError;

    if (existing) {
      console.info(JSON.stringify({ event: "admin.users.grant", actorId: auth.session.userId, targetId: userId, status: 200 }));
      return Response.json({
        userId,
        isAdmin: true,
        isSuperAdmin: existing.is_superadmin === true,
        alreadyAdmin: true,
      });
    }

    // Otorga únicamente admin de contenido (nunca superadmin) — FR-013. Idempotente.
    const { error: insertError } = await admin
      .from("admins")
      .upsert(
        { user_id: userId, email, is_superadmin: false },
        { onConflict: "user_id", ignoreDuplicates: true },
      );
    if (insertError) throw insertError;

    console.info(JSON.stringify({ event: "admin.users.grant", actorId: auth.session.userId, targetId: userId, status: 200 }));
    return Response.json({ userId, isAdmin: true, isSuperAdmin: false, alreadyAdmin: false });
  } catch (err) {
    // Diagnóstico server-only: mensajes de error de Supabase/Postgres, sin datos de usuario.
    const detail = err instanceof Error ? err.message.slice(0, 200) : "unknown";
    console.error(JSON.stringify({ event: "admin.users.grant", actorId: auth.session.userId, targetId: userId, status: 500, error: detail }));
    return Response.json({ error: "No se pudo otorgar el privilegio." }, { status: 500 });
  }
}
