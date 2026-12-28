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

test("la página no tiene violaciones axe WCAG AA tras la carga", async ({
  page,
}) => {
  await waitForCatalog(page);
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa"])
    .analyze();
  expect(summarize(results.violations)).toEqual([]);
});

test("búsqueda accesible: foco, conteo en aria-live, selección por teclado y Escape", async ({
  page,
}) => {
  await waitForCatalog(page);
  const search = page.getByLabel("Buscar por título o número");
  await search.focus();
  await expect(search).toBeFocused();
  await search.fill("");
  await page.keyboard.type("2");

  await expect(search).toHaveValue("2");
  const status = page.locator("#search-status");
  await expect(status).toContainText(/resultado/);

  // Escape limpia la consulta
  await page.keyboard.press("Escape");
  await expect(search).toHaveValue("");

  // Volver a buscar y seleccionar primer resultado con teclado
  await page.keyboard.type("2");
  const firstResult = page
    .getByRole("list", { name: "Resultados de búsqueda" })
    .getByRole("button")
    .first();
  await firstResult.focus();
  await expect(firstResult).toBeFocused();
  await page.keyboard.press("Enter");

  await expect(search).toHaveValue("");
  await expect(page.getByRole("heading", { name: "DULCE COMUNIÓN" })).toBeVisible();
});

test("navegador: selector y botones anterior/siguiente operables por teclado", async ({
  page,
}) => {
  await waitForCatalog(page);

  const prev = page.getByRole("button", { name: "Anterior" });
  const next = page.getByRole("button", { name: "Siguiente" });
  await expect(prev).toBeDisabled();
  await expect(next).toBeEnabled();

  // Avanzar al himno 2 con teclado sobre Siguiente
  await next.focus();
  await expect(next).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: "DULCE COMUNIÓN" })).toBeVisible();
  await expect(prev).toBeEnabled();

  // Selector de número por teclado: abrir, mover con flechas y seleccionar
  const trigger = page.getByRole("combobox", {
    name: "Seleccionar número de himno",
  });
  await expect(trigger).toBeVisible();
  await trigger.focus();
  await expect(trigger).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("listbox")).toBeVisible();
  await expect(
    page.getByRole("option", { name: /^2 —/ })
  ).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(
    page.getByRole("option", { name: /^3 —/ })
  ).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("listbox")).toBeHidden();
  await expect(page.getByRole("heading", { name: "TODO A CRISTO YO ME RINDO" })).toBeVisible();
});
