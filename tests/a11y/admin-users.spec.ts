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

async function setAdminSessionCookie(page: Page): Promise<void> {
  const session = {
    access_token: "mock-access-token",
    token_type: "bearer",
    expires_in: 3600,
    expires_at: Math.floor(Date.now() / 1000) + 3600,
    refresh_token: "mock-refresh-token",
    user: {
      id: "admin-1",
      aud: "authenticated",
      role: "authenticated",
      email: "admin@example.com",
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

const USERS = [
  { id: "aaaaaaaa-1111-4111-8111-111111111111", email: "admin@example.com", createdAt: "2026-01-01T00:00:00Z", isAdmin: true },
  { id: "bbbbbbbb-2222-4222-8222-222222222222", email: "maria@example.com", createdAt: "2026-02-01T00:00:00Z", isAdmin: false },
  { id: "cccccccc-3333-4333-8333-333333333333", email: "pedro@example.com", createdAt: "2026-03-01T00:00:00Z", isAdmin: false },
];

function summarize(violations: { id: string; nodes: unknown[] }[]): string[] {
  return violations.map((v) => `${v.id} (${v.nodes.length} nodos)`);
}

async function openUsuarios(page: Page): Promise<void> {
  await setAdminSessionCookie(page);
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
  await page.route("**/api/admin/users?*", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ users: USERS, nextCursor: null }),
    });
  });
  await page.goto("/repertorios/usuarios/");
  await expect(page.getByRole("columnheader", { name: "Correo" })).toBeVisible({ timeout: 25_000 });
}

test("la tabla de usuarios cumple axe WCAG AA", async ({ page }) => {
  await openUsuarios(page);
  await expect(page.getByRole("table")).toBeVisible();
  await expect(page.getByRole("cell", { name: "maria@example.com", exact: true })).toBeVisible();
  await expect(page.getByText("Administrador", { exact: true })).toBeVisible();

  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
  expect(summarize(results.violations)).toEqual([]);
});

test("selección por teclado y otorgamiento masivo actualizan la tabla", async ({ page }) => {
  await openUsuarios(page);
  await page.route("**/api/admin/users/*/grant", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ userId: "x", isAdmin: true, alreadyAdmin: false }),
    });
  });

  // Selección individual por teclado (Space sobre el checkbox de la fila).
  const maria = page.getByRole("checkbox", { name: "Seleccionar maria@example.com" });
  await maria.focus();
  await maria.press("Space");
  await expect(page.getByText("1 usuario(s) seleccionado(s)")).toBeVisible();

  // Seleccionar todos los restantes con el checkbox de la cabecera.
  const header = page.getByRole("checkbox", { name: /Seleccionar todos los usuarios/ });
  await header.focus();
  await header.press("Space");
  await expect(page.getByText("2 usuario(s) seleccionado(s)")).toBeVisible();

  // Otorgamiento masivo con confirmación.
  page.once("dialog", (dialog) => void dialog.accept());
  await page.getByRole("button", { name: /Otorgar admin \(2\)/ }).click();
  await expect(page.getByText("Privilegios otorgados a 2 usuario(s).")).toBeVisible({ timeout: 15_000 });

  // Los dos usuarios pasan a estado Administrador y la selección se limpia.
  await expect(page.getByText("Administrador", { exact: true })).toHaveCount(3);
  await expect(page.getByRole("checkbox", { name: /Seleccionar todos los usuarios/ })).toBeDisabled();

  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
  expect(summarize(results.violations)).toEqual([]);
});
