import fs from "node:fs";
import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";

const BASE_URL = "http://127.0.0.1:3100";

const HYMNS = [
  { id: "hymn-1", number: 1, title: "PRIMER HIMNO", key: "C", body: "{key: C}\nLínea uno" },
  { id: "hymn-2", number: 2, title: "SEGUNDO HIMNO", key: "G", body: "{key: G}\nLínea dos" },
];

function storageKey(): string {
  const envFile = fs.readFileSync(`${process.cwd()}/.env.local`, "utf8");
  const match = envFile.match(/^NEXT_PUBLIC_SUPABASE_URL=(.+)$/m);
  const host = (match?.[1] ?? "").trim().replace(/^https?:\/\//, "").split(".")[0];
  return `sb-${host}-auth-token`;
}

async function setSessionCookie(page: Page, userId: string): Promise<void> {
  const session = {
    access_token: "mock-access-token",
    token_type: "bearer",
    expires_in: 3600,
    expires_at: Math.floor(Date.now() / 1000) + 3600,
    refresh_token: "mock-refresh-token",
    user: {
      id: userId,
      aud: "authenticated",
      role: "authenticated",
      email: "test@example.com",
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

function summarize(violations: { id: string; nodes: unknown[] }[]): string[] {
  return violations.map((v) => `${v.id} (${v.nodes.length} nodos)`);
}

async function openHymnApp(page: Page, admin: boolean): Promise<void> {
  if (admin) await setSessionCookie(page, "admin-1");

  await page.route("**/auth/v1/user*", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ id: admin ? "admin-1" : "reader-1", aud: "authenticated", role: "authenticated" }),
    });
  });
  await page.route("**/rest/v1/admins*", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(admin ? [{ user_id: "admin-1" }] : []),
    });
  });
  await page.route("**/rest/v1/hymns*", async (route) => {
    await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(HYMNS) });
  });

  await page.goto("/");
  await expect(page.getByRole("heading", { name: "PRIMER HIMNO" })).toBeVisible({ timeout: 25_000 });
}

test("barra unificada y consulta de uso bajo demanda para administrador", async ({ page }) => {
  await openHymnApp(page, true);
  await page.route("**/rest/v1/repertoire_hymns*", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify([
        { repertoire_id: "rep-1", repertoires: { id: "rep-1", event_name: "Culto domingo", event_date: "2026-12-20", created_at: "2026-12-20T00:00:00Z" } },
      ]),
    });
  });

  const header = page.locator("article#hymn-display header");
  const usageButton = page.getByRole("button", { name: "Consultar uso en repertorios" });

  await expect(header.getByRole("group", { name: "Navegación de himnos" })).toBeVisible();
  await expect(header.getByRole("group", { name: "Controles de tonalidad" })).toBeVisible();
  await expect(header.getByRole("group", { name: "Acciones de administración" })).toBeVisible();
  await expect(header.getByRole("group", { name: "Consulta de uso" })).toBeVisible();
  await expect(usageButton).toHaveAttribute("aria-expanded", "false");
  await expect(page.locator("#hymn-usage-detail")).toBeHidden();

  await usageButton.click();
  await expect(usageButton).toHaveAttribute("aria-expanded", "true");
  await expect(page.locator("#hymn-usage-detail")).toContainText("1 repertorio(s)");
  await expect(page.getByRole("link", { name: "Culto domingo" })).toBeVisible();

  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
  expect(summarize(results.violations)).toEqual([]);
});

test("consulta de uso sin repertorios y con error amigable", async ({ page }) => {
  await openHymnApp(page, true);
  const usageButton = page.getByRole("button", { name: "Consultar uso en repertorios" });

  await page.route("**/rest/v1/repertoire_hymns*", async (route) => {
    await route.fulfill({ status: 200, contentType: "application/json", body: "[]" });
  });
  await usageButton.click();
  await expect(page.locator("#hymn-usage-detail")).toContainText("Este himno aún no se ha usado en repertorios.");

  await usageButton.click();
  await expect(page.locator("#hymn-usage-detail")).toBeHidden();

  await page.unroute("**/rest/v1/repertoire_hymns*");
  await page.route("**/rest/v1/repertoire_hymns*", async (route) => {
    await route.fulfill({ status: 500, contentType: "application/json", body: "{}" });
  });
  await usageButton.click();
  await expect(page.locator("#hymn-usage-detail").getByRole("alert")).toContainText("No se pudo cargar el uso");
  await expect(page.getByRole("button", { name: "Siguiente" })).toBeEnabled();
});

test("formulario de agregar oculta la barra y al cerrar la restaura", async ({ page }) => {
  await openHymnApp(page, true);
  const header = page.locator("article#hymn-display header");

  await page.getByRole("button", { name: "Agregar" }).click();
  await expect(page.getByRole("heading", { name: "Nuevo himno" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Crear" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Cancelar" })).toBeVisible();
  await expect(page.getByRole("group", { name: "Navegación de himnos" })).toHaveCount(0);
  await expect(page.getByRole("group", { name: "Controles de tonalidad" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Consultar uso en repertorios" })).toHaveCount(0);
  await expect(header).toHaveCount(0);

  await page.getByRole("button", { name: "Cancelar" }).click();
  await expect(page.getByRole("heading", { name: "PRIMER HIMNO" })).toBeVisible();
  await expect(page.locator("article#hymn-display header").getByRole("group", { name: "Navegación de himnos" })).toBeVisible();
});

test("lector no ve controles administrativos ni consulta de uso", async ({ page }) => {
  await openHymnApp(page, false);
  await expect(page.getByRole("group", { name: "Navegación de himnos" })).toBeVisible();
  await expect(page.getByRole("group", { name: "Controles de tonalidad" })).toBeVisible();
  await expect(page.getByRole("group", { name: "Acciones de administración" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Consultar uso en repertorios" })).toHaveCount(0);

  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
  expect(summarize(results.violations)).toEqual([]);
});

test("barra sin desbordamiento horizontal a 360 px", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await openHymnApp(page, true);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(1);
  await expect(page.getByRole("button", { name: "Consultar uso en repertorios" })).toBeVisible();
});
