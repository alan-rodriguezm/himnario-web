import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";

async function waitForCatalog(page: Page): Promise<void> {
  await page.goto("/");
  await expect(page.getByText(/himnos cargados desde/)).toBeVisible({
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

test("búsqueda accesible: foco, escritura y Escape", async ({ page }) => {
  await waitForCatalog(page);
  const search = page.getByLabel("Buscar himno por título o número");
  await search.focus();
  await expect(search).toBeFocused();
  await search.fill("");
  await page.keyboard.type("1");
  await expect(search).toHaveValue("1");
  await page.keyboard.press("Escape");
  await expect(search).toHaveValue("");
});

test("navegador: selector de número operable por teclado", async ({ page }) => {
  await waitForCatalog(page);
  const trigger = page.getByRole("combobox", {
    name: "Seleccionar número de himno",
  });
  await expect(trigger).toBeVisible();
  await trigger.focus();
  await expect(trigger).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("listbox")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("listbox")).toBeHidden();
});
