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

const HYMNS = [
  { id: "11111111-1111-4111-8111-111111111111", number: 120, title: "Gracia abundante", key: "C", body: "" },
  { id: "22222222-2222-4222-8222-222222222222", number: 45, title: "Cristo es Señor", key: "G", body: "" },
  { id: "33333333-3333-4333-8333-333333333333", number: 7, title: "Canto de alabanza", key: "D", body: "" },
];

function summarize(violations: { id: string; nodes: unknown[] }[]): string[] {
  return violations.map((v) => `${v.id} (${v.nodes.length} nodos)`);
}

async function mockAdminAndCatalog(page: Page): Promise<void> {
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
  await page.route("**/rest/v1/hymns*", async (route) => {
    await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(HYMNS) });
  });
  await page.route("**/rest/v1/repertoire_hymns*", async (route) => {
    await route.fulfill({ status: 200, contentType: "application/json", body: "[]" });
  });
  await page.route("**/rest/v1/rpc/create_repertoire*", async (route) => {
    await route.fulfill({ status: 200, contentType: "application/json", body: '"44444444-4444-4444-8444-444444444444"' });
  });
  await page.route("**/rest/v1/repertoires*", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify([{
        id: "44444444-4444-4444-8444-444444444444",
        event_name: "Culto de prueba",
        event_date: new Date().toISOString().slice(0, 10),
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      }]),
    });
  });
}

async function openNewRepertoire(page: Page): Promise<void> {
  await setAdminSessionCookie(page);
  await mockAdminAndCatalog(page);
  await page.goto("/repertorios/nuevo");
  await expect(page.getByRole("button", { name: "Crear repertorio" })).toBeVisible({ timeout: 25_000 });
}

test("formulario de creación cumple axe WCAG AA", async ({ page }) => {
  await openNewRepertoire(page);
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
  expect(summarize(results.violations)).toEqual([]);
});

test("crear repertorio en una sola vista con fecha hoy, búsqueda y un clic", async ({ page }) => {
  await openNewRepertoire(page);
  const today = await page.evaluate(() => {
    const now = new Date();
    return new Date(now.getTime() - now.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
  });
  await expect(page.getByLabel("Fecha del evento")).toHaveAttribute("data-date", today);
  await expect(page.getByRole("status", { name: /Himnos del repertorio/ })).toHaveText("Himnos del repertorio (0)");

  const search = page.getByLabel("Buscar himno (número o título)");
  await expect(page.getByRole("button", { name: /^Agregar / })).toHaveCount(0);

  await search.fill("gracia");
  await page.getByRole("button", { name: /Agregar 120\. Gracia abundante/ }).click();
  await expect(page.getByRole("status", { name: /Himnos del repertorio/ })).toHaveText("Himnos del repertorio (1)");

  await search.fill("cristo");
  await page.getByRole("button", { name: /Agregar 45\. Cristo es Señor/ }).click();
  await expect(page.getByRole("status", { name: /Himnos del repertorio/ })).toHaveText("Himnos del repertorio (2)");

  await page.getByLabel("Nombre del evento").fill("Culto de prueba");
  await page.getByRole("button", { name: "Crear repertorio" }).click();
  await expect(page).toHaveURL(/\/repertorios\/detalle\/\?id=44444444-4444-4444-8444-444444444444/, { timeout: 15_000 });
});

async function addTwoHymns(page: Page): Promise<void> {
  const search = page.getByLabel("Buscar himno (número o título)");
  await search.fill("gracia");
  await page.getByRole("button", { name: /Agregar 120\. Gracia abundante/ }).click();
  await search.fill("cristo");
  await page.getByRole("button", { name: /Agregar 45\. Cristo es Señor/ }).click();
}

test("reordenar y quitar himnos por teclado sin violaciones axe", async ({ page }) => {
  await openNewRepertoire(page);
  await addTwoHymns(page);

  // Se acota al formulario: la navegación del layout también usa ul/li.
  const rows = page.locator("form li");
  await expect(rows).toHaveCount(2);
  await expect(rows.nth(0)).toContainText("120. Gracia abundante");
  await expect(rows.nth(1)).toContainText("45. Cristo es Señor");

  // Alternativa de teclado al arrastre: enfocar «Bajar» y activar con Enter.
  const bajar = page.getByRole("button", { name: "Bajar 120. Gracia abundante" });
  await bajar.focus();
  await bajar.press("Enter");
  await expect(rows.nth(0)).toContainText("45. Cristo es Señor");
  await expect(rows.nth(1)).toContainText("120. Gracia abundante");
  await expect(rows.nth(0)).toContainText("1.");

  let results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
  expect(summarize(results.violations)).toEqual([]);

  // Quitar con «×» por teclado; la numeración se renumera sola.
  const quitar = page.getByRole("button", { name: "Quitar 120. Gracia abundante" });
  await quitar.focus();
  await quitar.press("Enter");
  await expect(rows).toHaveCount(1);
  await expect(rows.nth(0)).toContainText("45. Cristo es Señor");
  await expect(page.getByRole("status", { name: /Himnos del repertorio/ })).toHaveText("Himnos del repertorio (1)");

  results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
  expect(summarize(results.violations)).toEqual([]);
});

test("disclosure «+ Etiqueta» con aria-expanded y axe tras cada interacción", async ({ page }) => {
  await openNewRepertoire(page);
  const search = page.getByLabel("Buscar himno (número o título)");
  await search.fill("gracia");
  await page.getByRole("button", { name: /Agregar 120\. Gracia abundante/ }).click();

  // El nombre alterna entre «+ Etiqueta para …» y «Etiqueta para …» según el estado.
  const toggle = page.getByRole("button", { name: /Etiqueta para 120\. Gracia abundante/ });
  await expect(toggle).toHaveAttribute("aria-expanded", "false");

  // Apertura por teclado.
  await toggle.focus();
  await toggle.press("Enter");
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await expect(page.getByRole("button", { name: "Santa Cena", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Sin etiqueta", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Ofrenda", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Final", exact: true })).toBeVisible();

  let results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
  expect(summarize(results.violations)).toEqual([]);

  // Asignar «Santa Cena»: el badge se muestra y el disclosure se cierra.
  await page.getByRole("button", { name: "Santa Cena", exact: true }).click();
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(page.locator("form li").first()).toContainText("Santa Cena");
  await expect(page.getByRole("button", { name: /Etiqueta para 120\. Gracia abundante/ })).toBeVisible();

  results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
  expect(summarize(results.violations)).toEqual([]);
});
