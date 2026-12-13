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

test("el himno mostrado no tiene violaciones axe WCAG AA", async ({
  page,
}) => {
  await waitForCatalog(page);
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa"])
    .analyze();
  expect(summarize(results.violations)).toEqual([]);
});

test("controles de tonalidad operables y con nombre accesible", async ({
  page,
}) => {
  await waitForCatalog(page);
  const group = page.getByRole("group", { name: "Controles de tonalidad" });
  await expect(group).toBeVisible();

  const up = page.getByRole("button", { name: "Subir tonalidad" });
  const down = page.getByRole("button", { name: "Bajar tonalidad" });
  const reset = page.getByRole("button", { name: "Restablecer tonalidad" });

  await expect(up).toBeVisible();
  await expect(down).toBeVisible();
  await expect(reset).toBeDisabled();

  await up.click();
  await expect(reset).toBeEnabled();
  await up.click();
  await down.click();
  await reset.click();
  await expect(reset).toBeDisabled();

  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa"])
    .analyze();
  expect(summarize(results.violations)).toEqual([]);
});
