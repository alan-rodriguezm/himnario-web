"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { UserDirectoryEntry } from "@/lib/types";
import { UserFacingError, safeErrorMessage } from "@/lib/errors";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

const PAGE_LIMIT = 50;

type LoadState = "loading" | "ready" | "error";

function fmt(date: string): string {
  if (!date) return "—";
  return new Date(date).toLocaleDateString("es-MX", { year: "numeric", month: "short", day: "numeric" });
}

function normalize(value: string): string {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
}

export default function AdminUsersPanel() {
  const [users, setUsers] = useState<UserDirectoryEntry[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [state, setState] = useState<LoadState>("loading");
  const [loadError, setLoadError] = useState<string | null>(null);
  const [filter, setFilter] = useState("");
  const [grantingId, setGrantingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  const load = useCallback(async (cursor?: string | null) => {
    setState("loading");
    setLoadError(null);
    try {
      const params = new URLSearchParams({ limit: String(PAGE_LIMIT) });
      if (cursor) params.set("cursor", cursor);
      const res = await fetch(`/api/admin/users?${params.toString()}`, { headers: { Accept: "application/json" } });
      const body = await res.json().catch(() => null);
      if (!res.ok) {
        // El contrato de la API define mensajes legibles en es-MX: seguros para el usuario.
        throw new UserFacingError(typeof body?.error === "string" ? body.error : "No se pudo cargar la lista de usuarios.");
      }
      const entries = Array.isArray(body?.users) ? (body.users as UserDirectoryEntry[]) : [];
      setUsers((prev) => (cursor ? [...prev, ...entries] : entries));
      setNextCursor(typeof body?.nextCursor === "string" ? body.nextCursor : null);
      setState("ready");
    } catch (err) {
      console.error("[admin-users] carga de usuarios:", err);
      setLoadError(safeErrorMessage(err, "No se pudo cargar la lista de usuarios. Intenta de nuevo."));
      setState("error");
    }
  }, []);

  useEffect(() => {
    void load(null);
  }, [load]);

  const filtered = useMemo(() => {
    const q = normalize(filter);
    if (!q) return users;
    return users.filter((user) => normalize(user.email).includes(q));
  }, [users, filter]);

  const grant = async (user: UserDirectoryEntry) => {
    if (!confirm(`¿Otorgar privilegios de administrador a ${user.email}?`)) return;
    setGrantingId(user.id);
    setActionError(null);
    setActionNotice(null);
    try {
      const res = await fetch(`/api/admin/users/${encodeURIComponent(user.id)}/grant`, {
        method: "POST",
        headers: { Accept: "application/json" },
      });
      const body = await res.json().catch(() => null);
      if (!res.ok) {
        // El contrato de la API define mensajes legibles en es-MX: seguros para el usuario.
        throw new UserFacingError(typeof body?.error === "string" ? body.error : "No se pudo otorgar el privilegio.");
      }
      setUsers((prev) =>
        prev.map((entry) => (entry.id === user.id ? { ...entry, isAdmin: true } : entry)),
      );
      setActionNotice(
        body?.alreadyAdmin
          ? `${user.email} ya tenía privilegios de administrador.`
          : `Se otorgaron privilegios de administrador a ${user.email}.`,
      );
    } catch (err) {
      console.error("[admin-users] otorgar privilegio:", err);
      setActionError(safeErrorMessage(err, "No se pudo otorgar el privilegio. Intenta de nuevo."));
    } finally {
      setGrantingId(null);
    }
  };

  return (
    <div className="space-y-3">
      <div>
        <label className="block text-sm font-medium text-slate-700" htmlFor="users_filter">
          Filtrar por correo
        </label>
        <Input
          id="users_filter"
          className="mt-1"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          placeholder="Ej. maria@"
          autoComplete="off"
        />
      </div>

      {actionError && (
        <Alert role="alert" variant="destructive">
          <AlertTitle>No se pudo otorgar el privilegio</AlertTitle>
          <AlertDescription>
            <p>{actionError}</p>
            <p className="mt-1">El estado de la lista no cambió; puedes reintentar la acción.</p>
          </AlertDescription>
        </Alert>
      )}
      {actionNotice && (
        <Alert role="status">
          <AlertTitle>Privilegios actualizados</AlertTitle>
          <AlertDescription>{actionNotice}</AlertDescription>
        </Alert>
      )}
      {loadError && (
        <Alert role="alert" variant="destructive">
          <AlertTitle>Error al cargar usuarios</AlertTitle>
          <AlertDescription className="space-y-2">
            <p>{loadError}</p>
            <Button type="button" variant="outline" size="sm" onClick={() => void load(null)}>
              Reintentar
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {state === "loading" && users.length === 0 && (
        <p className="text-sm text-slate-600" role="status" aria-live="polite">
          Cargando usuarios…
        </p>
      )}

      {state !== "loading" && filtered.length === 0 && (
        <Card className="p-4 text-sm text-slate-600">
          {users.length === 0
            ? "Sin usuarios registrados."
            : "Sin resultados para el filtro. Ajusta el criterio sin perder la selección."}
        </Card>
      )}

      {filtered.length > 0 && (
        <ul className="space-y-2" aria-label="Usuarios existentes">
          {filtered.map((user) => (
            <li key={user.id}>
              <Card className="flex flex-wrap items-center justify-between gap-2 p-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-900">{user.email}</p>
                  <p className="text-xs text-slate-500">Creado: {fmt(user.createdAt)}</p>
                </div>
                {user.isAdmin ? (
                  <Badge>Administrador</Badge>
                ) : (
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    disabled={grantingId === user.id}
                    aria-label={`Otorgar admin a ${user.email}`}
                    onClick={() => void grant(user)}
                  >
                    {grantingId === user.id ? "Otorgando…" : "Otorgar admin"}
                  </Button>
                )}
              </Card>
            </li>
          ))}
        </ul>
      )}

      {nextCursor && state === "ready" && (
        <Button type="button" variant="outline" onClick={() => void load(nextCursor)}>
          Cargar más
        </Button>
      )}
    </div>
  );
}
