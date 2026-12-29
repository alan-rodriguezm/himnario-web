/**
 * Limitador de solicitudes en memoria por IP (constitution: Seguridad de
 * Aplicaciones — "Rate limiting").
 *
 * LIMITACIÓN DOCUMENTADA: los contadores son por instancia del proceso. En
 * Vercel serverless cada instancia tiene su propio bucket, por lo que el
 * límite efectivo es 60 solicitudes/minuto POR INSTANCIA, no global. Para un
 * límite global haría falta un store distribuido (p. ej. Upstash Redis).
 */
const WINDOW_MS = 60_000;
const MAX_REQUESTS = 60;
/** Umbral de depuración oportunista para evitar crecimiento sin fin del mapa. */
const PRUNE_THRESHOLD = 1000;

type Bucket = { count: number; resetAt: number };

const buckets = new Map<string, Bucket>();

function pruneExpired(now: number): void {
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) buckets.delete(key);
  }
}

export function checkRateLimit(key: string): { allowed: boolean; retryAfterSeconds: number } {
  const now = Date.now();
  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    if (buckets.size >= PRUNE_THRESHOLD) pruneExpired(now);
    buckets.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return { allowed: true, retryAfterSeconds: 0 };
  }
  if (bucket.count >= MAX_REQUESTS) {
    return { allowed: false, retryAfterSeconds: Math.ceil((bucket.resetAt - now) / 1000) };
  }
  bucket.count += 1;
  return { allowed: true, retryAfterSeconds: 0 };
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() || "unknown";
  return request.headers.get("x-real-ip")?.trim() || "unknown";
}

export function rateLimitResponse(retryAfterSeconds: number): Response {
  return Response.json(
    { error: "Demasiadas solicitudes. Intenta de nuevo en unos instantes." },
    {
      status: 429,
      headers: { "Retry-After": String(retryAfterSeconds) },
    },
  );
}
