"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { UserDirectoryEntry } from "@/lib/types";
import { UserFacingError, safeErrorMessage } from "@/lib/errors";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { Users } from "lucide-react";

const PAGE_LIMIT = 50;

type LoadState = "loading" | "ready" | "error";

function fmt(date: string): string {
  if (!date) return "—";
  return new Date(date).toLocaleDateString("es-MX", { year: "numeric", month: "short", day: "numeric" });
}

function normalize(value: string): string {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
}

function roleLabel(user: UserDirectoryEntry): string {
  if (user.isSuperAdmin) return "Superadministrador";
  if (user.isAdmin) return "Admin de contenido";
  return "Sin privilegios";
}

export default function AdminUsersPanel() {
  const [users, setUsers] = useState<UserDirectoryEntry[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [state, setState] = useState<LoadState>("loading");
  const [loadError, setLoadError] = useState<string | null>(null);
  const [filter, setFilter] = useState("");
  const [grantingId, setGrantingId] = useState<string | null>(null);
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
  const [bulkBusy, setBulkBusy] = useState(false);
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

  // Selección válida: solo filas visibles sin privilegios (el filtro puede ocultar filas).
  const selectableIds = useMemo(
    () => filtered.filter((user) => !user.isAdmin).map((user) => user.id),
    [filtered],
  );
  const selectedVisible = useMemo(
    () => selectableIds.filter((id) => selected.has(id)),
    [selectableIds, selected],
  );
  const allSelected = selectableIds.length > 0 && selectedVisible.length === selectableIds.length;
  const someSelected = selectedVisible.length > 0;

  const toggleRow = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleAll = () => {
    setSelected((prev) => {
      if (allSelected) return new Set([...prev].filter((id) => !selectableIds.includes(id)));
      return new Set([...prev, ...selectableIds]);
    });
  };

  const grantRequest = async (id: string): Promise<void> => {
    const res = await fetch(`/api/admin/users/${encodeURIComponent(id)}/grant`, {
      method: "POST",
      headers: { Accept: "application/json" },
    });
    const body = await res.json().catch(() => null);
    if (!res.ok) {
      // El contrato de la API define mensajes legibles en es-MX: seguros para el usuario.
      throw new UserFacingError(typeof body?.error === "string" ? body.error : "No se pudo otorgar el privilegio.");
    }
  };

  const markAdmin = (ids: Iterable<string>) => {
    const idSet = new Set(ids);
    setUsers((prev) =>
      prev.map((entry) => (idSet.has(entry.id) ? { ...entry, isAdmin: true, isSuperAdmin: false } : entry)),
    );
  };

  const grant = async (user: UserDirectoryEntry) => {
    // Otorga SOLO admin de contenido (nunca superadmin) — FR-013.
    if (!confirm(`¿Otorgar privilegios de administrador de contenido a ${user.email}?`)) return;
    setGrantingId(user.id);
    setActionError(null);
    setActionNotice(null);
    try {
      await grantRequest(user.id);
      markAdmin([user.id]);
      setSelected((prev) => {
        const next = new Set(prev);
        next.delete(user.id);
        return next;
      });
      setActionNotice(`Se otorgaron privilegios de administrador de contenido a ${user.email}.`);
    } catch (err) {
      console.error("[admin-users] otorgar privilegio:", err);
      setActionError(safeErrorMessage(err, "No se pudo otorgar el privilegio. Intenta de nuevo."));
    } finally {
      setGrantingId(null);
    }
  };

  const grantSelected = async () => {
    const targets = filtered.filter((user) => selected.has(user.id) && !user.isAdmin);
    if (targets.length === 0) return;
    if (!confirm(`¿Otorgar privilegios de administrador de contenido a ${targets.length} usuario(s)?`)) return;
    setBulkBusy(true);
    setActionError(null);
    setActionNotice(null);
    try {
      const results = await Promise.allSettled(targets.map((user) => grantRequest(user.id)));
      const okUsers = targets.filter((_, i) => results[i].status === "fulfilled");
      const failedUsers = targets.filter((_, i) => results[i].status !== "fulfilled");
      markAdmin(okUsers.map((u) => u.id));
      // Los que fallaron quedan seleccionados para reintentar sin volver a elegirlos.
      setSelected(new Set(failedUsers.map((u) => u.id)));
      const failedText =
        failedUsers.length === 0
          ? ""
          : failedUsers.length <= 3
            ? ` Error en: ${failedUsers.map((u) => u.email).join(", ")}.`
            : ` Error en ${failedUsers.length} usuarios (siguen seleccionados para reintentar).`;
      setActionNotice(`Privilegios de administrador de contenido otorgados a ${okUsers.length} usuario(s).${failedText}`);
    } catch (err) {
      console.error("[admin-users] otorgar masivo:", err);
      setActionError(safeErrorMessage(err, "No se pudo otorgar los privilegios. Intenta de nuevo."));
    } finally {
      setBulkBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <Field className="gap-1">
        <FieldLabel htmlFor="users_filter">
          Filtrar por correo
        </FieldLabel>
        <Input
          id="users_filter"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          placeholder="Ej. maria@"
          autoComplete="off"
        />
      </Field>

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
          <AlertDescription className="flex flex-col gap-2">
            <p>{loadError}</p>
            <Button type="button" variant="outline" size="sm" onClick={() => void load(null)}>
              Reintentar
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {state === "loading" && users.length === 0 && (
        <p className="text-sm text-muted-foreground" role="status" aria-live="polite">
          Cargando usuarios…
        </p>
      )}

      {state !== "loading" && filtered.length === 0 && (
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <Users aria-hidden="true" />
            </EmptyMedia>
            <EmptyTitle>
              {users.length === 0 ? "Sin usuarios registrados" : "Sin resultados para el filtro"}
            </EmptyTitle>
            <EmptyDescription>
              {users.length === 0
                ? "Cuando alguien inicie sesión aparecerá en esta lista."
                : "Ajusta el criterio de búsqueda sin perder la selección."}
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      )}

      {filtered.length > 0 && (
        <>
          {someSelected && (
            <div
              className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-info-border bg-info px-3 py-2"
              role="status"
              aria-live="polite"
            >
              <p className="text-sm font-medium text-info-foreground">
                {selectedVisible.length} usuario(s) seleccionado(s)
              </p>
              <div className="flex flex-wrap gap-2">
                <Button type="button" size="sm" onClick={() => void grantSelected()} disabled={bulkBusy}>
                  {bulkBusy && <Spinner data-icon="inline-start" aria-hidden="true" />}
                  {bulkBusy ? "Otorgando…" : `Otorgar admin de contenido (${selectedVisible.length})`}
                </Button>
                <Button type="button" variant="ghost" size="sm" onClick={() => setSelected(new Set())} disabled={bulkBusy}>
                  Limpiar selección
                </Button>
              </div>
            </div>
          )}

          <div
            tabIndex={0}
            role="region"
            aria-label="Tabla de usuarios"
            className="max-h-[65vh] overflow-auto rounded-md border border-border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <table className="w-full border-collapse text-sm">
              <caption className="sr-only">
                Usuarios existentes con su estado de administrador
              </caption>
              <thead className="sticky top-0 z-10 bg-muted text-left text-xs uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th scope="col" className="w-12 px-3 py-2">
                    <Checkbox
                      aria-label="Seleccionar todos los usuarios sin privilegios de esta vista"
                      checked={allSelected ? true : someSelected ? "indeterminate" : false}
                      onCheckedChange={() => toggleAll()}
                      disabled={selectableIds.length === 0 || bulkBusy}
                    />
                  </th>
                  <th scope="col" className="px-3 py-2 font-semibold">Correo</th>
                  <th scope="col" className="hidden px-3 py-2 font-semibold md:table-cell">Creado</th>
                  <th scope="col" className="px-3 py-2 font-semibold">Privilegios</th>
                  <th scope="col" className="px-3 py-2 font-semibold">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border bg-card">
                {filtered.map((user) => (
                  <tr key={user.id} className="hover:bg-muted/50">
                    <td className="px-3 py-2 align-middle">
                      <Checkbox
                        checked={selected.has(user.id)}
                        onCheckedChange={() => toggleRow(user.id)}
                        disabled={user.isAdmin || bulkBusy}
                        aria-label={
                          user.isAdmin
                            ? `${user.email} ya es ${roleLabel(user).toLowerCase()}; no se puede seleccionar`
                            : `Seleccionar ${user.email}`
                        }
                      />
                    </td>
                    <td className="break-all px-3 py-2 font-medium text-foreground">{user.email}</td>
                    <td className="hidden whitespace-nowrap px-3 py-2 text-muted-foreground md:table-cell">{fmt(user.createdAt)}</td>
                    <td className="px-3 py-2">
                      {user.isSuperAdmin ? (
                        <Badge>Superadministrador</Badge>
                      ) : user.isAdmin ? (
                        <Badge variant="secondary">Admin de contenido</Badge>
                      ) : (
                        <span className="text-xs text-muted-foreground">Sin privilegios</span>
                      )}
                    </td>
                    <td className="px-3 py-2">
                      {user.isAdmin ? (
                        <span aria-hidden="true" className="text-muted-foreground">—</span>
                      ) : (
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          disabled={grantingId === user.id || bulkBusy}
                          aria-label={`Otorgar admin de contenido a ${user.email}`}
                          onClick={() => void grant(user)}
                        >
                          {grantingId === user.id && <Spinner data-icon="inline-start" aria-hidden="true" />}
                          {grantingId === user.id ? "Otorgando…" : "Otorgar admin"}
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p className="text-xs text-muted-foreground" role="status" aria-live="polite">
            {filtered.length} usuario(s) en vista{nextCursor ? "" : " (lista completa)"}
          </p>
        </>
      )}

      {nextCursor && state === "ready" && (
        <Button type="button" variant="outline" onClick={() => void load(nextCursor)}>
          Cargar más
        </Button>
      )}
    </div>
  );
}
