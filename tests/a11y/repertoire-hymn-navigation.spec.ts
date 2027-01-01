import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";

const RID = "44444444-4444-4444-8444-444444444444";

const HYMNS = [
  { id: "hymn-1", number: 1, title: "PRIMER HIMNO", key: "C", body: "{key: C}\nLínea uno" },
  { id: "hymn-2", number: 2, title: "SEGUNDO HIMNO", key: "G", body: "{key: G}\nLínea dos" },
];

function summarize(violations: { id: string; nodes: unknown[] }[]): string[] {
  return violations.map((v) => `${v.id} (${v.nodes.length} nodos)`);
}

async function mockRepertoire(page: Page, includeSecondHymn = true): Promise<void> {
  await page.route("**/rest/v1/repertoires*", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify([{
        id: RID,
        event_name: "Culto de prueba",
        event_date: "2026-12-20",
        created_at: "2026-12-20T00:00:00Z",
        updated_at: "2026-12-20T00:00:00Z",
        repertoire_hymns: [
          { position: 1, hymn_id: HYMNS[0].id, service_label: "santa_cena", hymns: HYMNS[0] },
          { position: 2, hymn_id: includeSecondHymn ? HYMNS[1].id : null, service_label: null, hymns: includeSecondHymn ? HYMNS[1] : null },
        ],
      }]),
    });
  });
}

test("navegación y tonalidad al nivel del título en el himno del repertorio", async ({ page }) => {
  await mockRepertoire(page);
  await page.goto(`/repertorios/detalle/himno?rid=${RID}&pos=1`);
  await expect(page.getByRole("heading", { name: "PRIMER HIMNO" })).toBeVisible({ timeout: 25_000 });

  const header = page.locator("article#hymn-display header");
  const nav = header.getByRole("group", { name: "Navegación de himnos" });
  const tone = header.getByRole("group", { name: "Controles de tonalidad" });

  await expect(nav).toBeVisible();
  await expect(tone).toBeVisible();
  await expect(header.getByText("Santa Cena")).toBeVisible();
  await expect(page.getByRole("group", { name: "Navegación de himnos" })).toHaveCount(1);
  await expect(nav.getByRole("button", { name: "Anterior" })).toBeDisabled();
  await expect(nav.getByRole("button", { name: "Siguiente" })).toBeEnabled();

  // Subir tonalidad y avanzar: la tonalidad se reinicia al cambiar de himno
  await header.getByRole("button", { name: "Subir tonalidad" }).click();
  await expect(header.getByRole("status")).toContainText("C#");
  await nav.getByRole("button", { name: "Siguiente" }).click();
  await expect(page).toHaveURL(/pos=2/);
  await expect(page.getByRole("heading", { name: "SEGUNDO HIMNO" })).toBeVisible();
  await expect(page.locator("article#hymn-display header").getByRole("status")).toContainText("G");
  await expect(nav.getByRole("button", { name: "Siguiente" })).toBeDisabled();
  await expect(nav.getByRole("button", { name: "Anterior" })).toBeEnabled();

  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
  expect(summarize(results.violations)).toEqual([]);
});

test("navegación disponible al nivel del título cuando el himno falta", async ({ page }) => {
  await mockRepertoire(page, false);
  await page.goto(`/repertorios/detalle/himno?rid=${RID}&pos=2`);
  await expect(page.getByRole("heading", { name: "Himno faltante" })).toBeVisible({ timeout: 25_000 });

  const nav = page.getByRole("group", { name: "Navegación de himnos" });
  await expect(nav).toBeVisible();
  await expect(nav.getByRole("button", { name: "Siguiente" })).toBeDisabled();
  await nav.getByRole("button", { name: "Anterior" }).click();
  await expect(page).toHaveURL(/pos=1/);
  await expect(page.getByRole("heading", { name: "PRIMER HIMNO" })).toBeVisible();
});

test("barra del himno del repertorio sin desbordamiento a 360 px", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await mockRepertoire(page);
  await page.goto(`/repertorios/detalle/himno?rid=${RID}&pos=1`);
  await expect(page.getByRole("heading", { name: "PRIMER HIMNO" })).toBeVisible({ timeout: 25_000 });
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(1);
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
  expect(summarize(results.violations)).toEqual([]);
});
