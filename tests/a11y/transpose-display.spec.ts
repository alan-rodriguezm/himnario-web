import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";

async function waitForCatalog(page: Page): Promise<void> {
  await page.goto("/");
  await expect(page.getByRole("region", { name: /^Catálogo/ })).toBeVisible({
    timeout: 25_000,
  });
}

function summarize(violations: { id: string; nodes: unknown[] }[]): string[] {
  return violations.map((v) => `${v.id} (${v.nodes.length} nodos)`);
}

test("el himno mostrado no tiene violaciones axe WCAG AA", async ({
  page,
}) => {
  await waitForCatalog(page);
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa"])
    .analyze();
  expect(summarize(results.violations)).toEqual([]);
});

test("controles de tonalidad operables por teclado y con nombre accesible", async ({
  page,
}) => {
  await waitForCatalog(page);
  const group = page.getByRole("group", { name: "Controles de tonalidad" });
  await expect(group).toBeVisible();

  const status = group.getByRole("status");
  const initialTone = await status.textContent();

  const up = page.getByRole("button", { name: "Subir tonalidad" });
  const down = page.getByRole("button", { name: "Bajar tonalidad" });
  const reset = page.getByRole("button", { name: "Restablecer tonalidad" });

  await expect(up).toBeVisible();
  await expect(down).toBeVisible();
  await expect(reset).toBeDisabled();

  await up.focus();
  await expect(up).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(reset).toBeEnabled();
  await expect(status).not.toHaveText(initialTone ?? "");

  await down.focus();
  await expect(down).toBeFocused();
  await page.keyboard.press("Space");
  await expect(reset).toBeDisabled();

  await up.focus();
  await page.keyboard.press("Space");
  await expect(reset).toBeEnabled();
  await reset.focus();
  await page.keyboard.press("Enter");
  await expect(reset).toBeDisabled();
  await expect(status).toHaveText(initialTone ?? "");

  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa"])
    .analyze();
  expect(summarize(results.violations)).toEqual([]);
});

test("himno inválido renderiza role='alert' accesible sin violaciones axe AA", async ({
  page,
}) => {
  await page.route("**/rest/v1/hymns*", async (route) => {
    await route.fulfill({ status: 200, contentType: "application/json", body: "[]" });
  });
  await page.route("**/chodpro/himnario.cho", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "text/plain; charset=utf-8",
      body: "{number: 1}\n{key: C}\n",
    });
  });

  await page.goto("/");
  const alert = page
    .getByRole("alert")
    .filter({ hasText: /Título de himno ausente/ });
  await expect(alert).toBeVisible({ timeout: 25_000 });

  const reportBtn = alert.getByRole("button", { name: "Reportar problema" });
  await expect(reportBtn).toBeVisible();
  await reportBtn.focus();
  await expect(reportBtn).toBeFocused();

  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa"])
    .analyze();
  expect(summarize(results.violations)).toEqual([]);
});

test("error de carga del catálogo renderiza role='alert' accesible sin violaciones axe AA", async ({
  page,
}) => {
  await page.route("**/rest/v1/hymns*", async (route) => {
    await route.fulfill({ status: 200, contentType: "application/json", body: "[]" });
  });
  await page.route("**/chodpro/himnario.cho", async (route) => {
    await route.fulfill({ status: 500, body: "Server error" });
  });

  await page.goto("/");
  const alert = page
    .getByRole("alert")
    .filter({ hasText: /No se pudo cargar el catálogo de himnos/ });
  await expect(alert).toBeVisible({ timeout: 25_000 });

  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa"])
    .analyze();
  expect(summarize(results.violations)).toEqual([]);
});
