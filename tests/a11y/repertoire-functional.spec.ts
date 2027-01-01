import fs from "node:fs";
import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";

const BASE_URL = "http://127.0.0.1:3100";

function storageKey(): string {
  const envFile = fs.readFileSync(`${process.cwd()}/.env.local`, "utf8");
  const match = envFile.match(/^NEXT_PUBLIC_SUPABASE_URL=(.+)$/m);
  const host = (match?.[1] ?? "").trim().replace(/^https?:\/\//, "").split(".")[0];
  return `sb-${host}-auth-token`;
}

async function setSessionCookie(page: Page, userId: string, email: string, role: string = "authenticated"): Promise<void> {
  const session = {
    access_token: "mock-access-token",
    token_type: "bearer",
    expires_in: 3600,
    expires_at: Math.floor(Date.now() / 1000) + 3600,
    refresh_token: "mock-refresh-token",
    user: {
      id: userId,
      aud: "authenticated",
      role,
      email,
      app_metadata: {},
      user_metadata: {},
      created_at: new Date().toISOString(),
    },
  };
  await page.context().addCookies([{
    name: storageKey(),
    value: "base64-" + Buffer.from(JSON.stringify(session)).toString("base64url"),
    url: BASE_URL,
  }]);
}

const HYMNS = [
  { id: "11111111-1111-4111-8111-111111111111", number: 120, title: "Gracia abundante", key: "C", body: "" },
  { id: "22222222-2222-4222-8222-222222222222", number: 45, title: "Cristo es Señor", key: "G", body: "" },
  { id: "33333333-3333-4333-8333-333333333333", number: 7, title: "Canto de alabanza", key: "D", body: "" },
];

function summarize(violations: { id: string; nodes: unknown[] }[]): string[] {
  return violations.map((v) => `${v.id} (${v.nodes.length} nodos)`);
}

const REPERTOIRE_ID = "44444444-4444-4444-8444-444444444444";
const REPERTOIRE = {
  id: REPERTOIRE_ID,
  event_name: "Culto de prueba",
  event_date: new Date().toISOString().slice(0, 10),
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
};

const ADMIN_USERS = [
  { id: "aaaaaaaa-1111-4111-8111-111111111111", email: "admin@example.com", createdAt: "2026-01-01T00:00:00Z", isAdmin: true },
  { id: "bbbbbbbb-2222-4222-8222-222222222222", email: "maria@example.com", createdAt: "2026-02-01T00:00:00Z", isAdmin: false },
];

async function mockCatalog(page: Page): Promise<void> {
  await page.route("**/rest/v1/hymns*", async (route) => {
    await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(HYMNS) });
  });
  await page.route("**/rest/v1/repertoire_hymns*", async (route) => {
    await route.fulfill({ status: 200, contentType: "application/json", body: "[]" });
  });
}

interface MockDetailItem {
  hymn_id: string;
  service_label?: string | null;
  hymn?: unknown;
}

async function mockRepertoireDetail(page: Page, updatedAt: string = REPERTOIRE.updated_at, items: MockDetailItem[] = []): Promise<void> {
  await page.route("**/rest/v1/repertoires*", async (route) => {
    const url = new URL(route.request().url());
    // Solicitud por ID (filtro de Supabase: ?id=eq.xxx) — usada por getRepertoireWithHymns
    if (url.searchParams.get("id")) {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify([{
          ...REPERTOIRE,
          updated_at: updatedAt,
          repertoire_hymns: items.map((it, idx) => ({
            position: idx + 1,
            hymn_id: it.hymn_id,
            service_label: it.service_label ?? null,
            hymns: it.hymn ?? null,
          })),
        }]),
      });
      return;
    }
    // Listado general
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify([REPERTOIRE]),
    });
  });
}

async function openDetailAsAdmin(page: Page, items: MockDetailItem[] = []): Promise<void> {
  await setSessionCookie(page, "admin-1", "admin@example.com");
  await mockCatalog(page);
  await mockRepertoireDetail(page, REPERTOIRE.updated_at, items);
  await page.route("**/auth/v1/user*", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ id: "admin-1", aud: "authenticated", role: "authenticated" }),
    });
  });
  await page.route("**/rest/v1/admins*", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify([{ user_id: "admin-1" }]),
    });
  });
  await page.goto(`/repertorios/detalle?id=${REPERTOIRE_ID}`);
  await expect(page.getByRole("heading", { name: "Culto de prueba" })).toBeVisible({ timeout: 25_000 });
}

async function openNewAsAdmin(page: Page): Promise<void> {
  await setSessionCookie(page, "admin-1", "admin@example.com");
  await mockCatalog(page);
  await page.route("**/auth/v1/user*", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ id: "admin-1", aud: "authenticated", role: "authenticated" }),
    });
  });
  await page.route("**/rest/v1/admins*", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify([{ user_id: "admin-1" }]),
    });
  });
  await page.route("**/rest/v1/rpc/create_repertoire*", async (route) => {
    await route.fulfill({ status: 200, contentType: "application/json", body: `"${REPERTOIRE_ID}"` });
  });
  await page.goto("/repertorios/nuevo");
  await expect(page.getByRole("button", { name: "Crear repertorio" })).toBeVisible({ timeout: 25_000 });
}

// ---------------------------------------------------------------------------
// Escenario 3: Editar y cancelar (SC-004, FR-011)
// ---------------------------------------------------------------------------

test("editar y cancelar no aplica cambios (SC-004, FR-011)", async ({ page }) => {
  await openDetailAsAdmin(page);

  // Entrar en modo edición.
  await page.getByRole("button", { name: "Editar" }).click();
  await expect(page.getByRole("heading", { name: "Editar repertorio" })).toBeVisible();

  // Cambiar el nombre del evento.
  const nombre = page.getByLabel("Nombre del evento");
  await nombre.fill("Culto modificado");

  // Cancelar: debe volver al detalle sin cambios.
  await page.getByRole("button", { name: "Cancelar" }).click();
  await expect(page.getByRole("heading", { name: "Culto de prueba" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Editar repertorio" })).not.toBeVisible();
});

// ---------------------------------------------------------------------------
// Escenario 5: Validación y errores (FR-009, FR-015)
// ---------------------------------------------------------------------------

test("bloquea guardado sin nombre y sin himnos, conserva datos (FR-009, FR-015)", async ({ page }) => {
  await openNewAsAdmin(page);

  // Intentar guardar sin nombre ni himnos.
  await page.getByRole("button", { name: "Crear repertorio" }).click();

  // Debe mostrarse error inline (validación: "El nombre del evento es requerido.") y conservar el formulario.
  await expect(page.getByRole("alert").filter({ hasText: /nombre del evento es requerido/i })).toBeVisible();
  await expect(page.getByLabel("Nombre del evento")).toHaveValue("");
  await expect(page).toHaveURL(/repertorios\/nuevo/);
});

test("muestra himno faltante en detalle cuando ya no está en el catálogo (FR-015)", async ({ page }) => {
  await setSessionCookie(page, "admin-1", "admin@example.com");
  await mockCatalog(page);

  // Simular que un himno del repertorio ya no está en el catálogo (join anidado en getRepertoireWithHymns).
  await page.route("**/rest/v1/repertoires*", async (route) => {
    const url = new URL(route.request().url());
    if (url.searchParams.get("id")) {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify([{
          ...REPERTOIRE,
          updated_at: "2026-12-29T00:00:00Z",
          repertoire_hymns: [{
            position: 1,
            hymn_id: "missing-hymn-id",
            service_label: null,
            hymns: null,
          }],
        }]),
      });
      return;
    }
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify([REPERTOIRE]),
    });
  });

  await page.route("**/auth/v1/user*", async (route) => {
    await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ id: "admin-1", aud: "authenticated", role: "authenticated" }) });
  });
  await page.route("**/rest/v1/admins*", async (route) => {
    await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify([{ user_id: "admin-1" }]) });
  });

  await page.goto(`/repertorios/detalle?id=${REPERTOIRE_ID}`);
  await expect(page.getByRole("heading", { name: "Culto de prueba" })).toBeVisible({ timeout: 25_000 });

  // En la vista de detalle se muestra el himno faltante.
  await expect(page.getByText(/Himno faltante/i)).toBeVisible();

  // Al editar, el formulario muestra la advertencia y el botón × para quitarlo.
  await page.getByRole("button", { name: "Editar" }).click();
  await expect(page.getByRole("heading", { name: "Editar repertorio" })).toBeVisible();
  await expect(page.getByText(/Himno faltante/i)).toBeVisible();
  await expect(page.getByRole("button", { name: /Quitar/i })).toBeVisible();
});

// ---------------------------------------------------------------------------
// Escenario 4: Edición concurrente (FR-016, Q1)
// ---------------------------------------------------------------------------

test("edición con versión desactualizada advierte stale_repertoire y no sobrescribe (FR-016, Q1)", async ({ page }) => {
  await setSessionCookie(page, "admin-1", "admin@example.com");
  await mockCatalog(page);

  // Cargar detalle con versión original y 2 himnos (para que la validación pase y llegue al RPC).
  await mockRepertoireDetail(page, REPERTOIRE.updated_at, [
    { hymn_id: HYMNS[0].id, hymn: HYMNS[0] },
    { hymn_id: HYMNS[1].id, hymn: HYMNS[1] },
  ]);
  await page.route("**/auth/v1/user*", async (route) => {
    await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ id: "admin-1", aud: "authenticated", role: "authenticated" }) });
  });
  await page.route("**/rest/v1/admins*", async (route) => {
    await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify([{ user_id: "admin-1" }]) });
  });
  await page.goto(`/repertorios/detalle?id=${REPERTOIRE_ID}`);
  await expect(page.getByRole("heading", { name: "Culto de prueba" })).toBeVisible({ timeout: 25_000 });

  // Abrir edición.
  await page.getByRole("button", { name: "Editar" }).click();
  await expect(page.getByRole("heading", { name: "Editar repertorio" })).toBeVisible();

  // Simular que otra sesión ya guardó: el RPC retorna 409 stale_repertoire.
  // isStaleError() en RepertoireForm detecta err.message o String(err) con "stale_repertoire".
  await page.route("**/rest/v1/rpc/update_repertoire_with_version*", async (route) => {
    await route.fulfill({
      status: 409,
      contentType: "application/json",
      body: JSON.stringify({ message: "stale_repertoire", code: "P0001" }),
    });
  });

  // Intentar guardar con versión desactualizada.
  await page.getByLabel("Nombre del evento").fill("Culto versión antigua");
  await page.getByRole("button", { name: "Guardar cambios" }).click();

  // Debe mostrarse aviso de versión desactualizada sin sobrescribir.
  await expect(page.getByRole("alert").filter({ hasText: /versión desactualizada|no sobrescribir/i })).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText(/versión desactualizada|no sobrescribir/i)).toBeVisible();
  await expect(page.getByRole("button", { name: /Recargar versión reciente/ })).toBeVisible();
});

// ---------------------------------------------------------------------------
// Escenario 6: Gestión de administradores (US4, FR-017/018/019, SC-008)
// ---------------------------------------------------------------------------

test("otorgar privilegios de administrador a usuario existente (US4, FR-017/018/019)", async ({ page }) => {
  await setSessionCookie(page, "admin-1", "admin@example.com");
  await page.route("**/auth/v1/user*", async (route) => {
    await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ id: "admin-1", aud: "authenticated", role: "authenticated" }) });
  });
  await page.route("**/rest/v1/admins*", async (route) => {
    await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify([{ user_id: "admin-1" }]) });
  });
  await page.route("**/api/admin/users?*", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ users: ADMIN_USERS, nextCursor: null }),
    });
  });
  await page.route("**/api/admin/users/*/grant", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ userId: "bbbbbbbb-2222-4222-8222-222222222222", isAdmin: true, alreadyAdmin: false }),
    });
  });

  await page.goto("/repertorios/usuarios/");
  await expect(page.getByRole("columnheader", { name: "Correo" })).toBeVisible({ timeout: 25_000 });

  // Seleccionar usuario no admin y otorgar privilegios.
  const maria = page.getByRole("checkbox", { name: "Seleccionar maria@example.com" });
  await maria.focus();
  await maria.press("Space");
  await expect(page.getByText("1 usuario(s) seleccionado(s)")).toBeVisible();

  page.once("dialog", (dialog) => void dialog.accept());
  await page.getByRole("button", { name: /Otorgar admin \(1\)/ }).click();
  await expect(page.getByText("Privilegios otorgados a 1 usuario(s).")).toBeVisible({ timeout: 15_000 });
});

test("usuario no administrador recibe 403 en rutas de administración (US4, SC-008)", async ({ page }) => {
  await setSessionCookie(page, "user-2", "maria@example.com", "authenticated");
  await page.route("**/auth/v1/user*", async (route) => {
    await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ id: "user-2", aud: "authenticated", role: "authenticated" }) });
  });
  await page.route("**/rest/v1/admins*", async (route) => {
    await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify([]) });
  });
  await page.route("**/api/admin/users?*", async (route) => {
    await route.fulfill({ status: 403, contentType: "application/json", body: JSON.stringify({ error: "Forbidden" }) });
  });

  await page.goto("/repertorios/usuarios/");
  await expect(page.getByRole("alert")).toBeVisible();
  await expect(page.getByText(/Acceso restringido|403|Forbidden/i)).toBeVisible();

  await expect(page).toHaveURL(/repertorios\/usuarios/);
});

// ---------------------------------------------------------------------------
// Escenario 7: Accesibilidad y móvil (SC-007)
// ---------------------------------------------------------------------------

test("formulario de creación cumple axe WCAG AA en móvil (SC-007)", async ({ page }) => {
  await setSessionCookie(page, "admin-1", "admin@example.com");
  await mockCatalog(page);
  await page.route("**/auth/v1/user*", async (route) => {
    await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ id: "admin-1", aud: "authenticated", role: "authenticated" }) });
  });
  await page.route("**/rest/v1/admins*", async (route) => {
    await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify([{ user_id: "admin-1" }]) });
  });
  await page.route("**/rest/v1/rpc/create_repertoire*", async (route) => {
    await route.fulfill({ status: 200, contentType: "application/json", body: `"${REPERTOIRE_ID}"` });
  });

  // Viewport móvil.
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/repertorios/nuevo");
  await expect(page.getByRole("button", { name: "Crear repertorio" })).toBeVisible({ timeout: 25_000 });

  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
  expect(summarize(results.violations)).toEqual([]);

  // No debe haber desplazamiento horizontal en móvil.
  const bodyScrollWidth = await page.evaluate(() => document.body.scrollWidth);
  const viewportWidth = page.viewportSize()!.width;
  expect(bodyScrollWidth).toBeLessThanOrEqual(viewportWidth + 2);
});
