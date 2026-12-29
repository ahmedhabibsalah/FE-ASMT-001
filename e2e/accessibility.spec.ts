import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { signIn } from "./helpers";

async function expectNoViolations(page: Page) {
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations).toEqual([]);
}

test("the main screens pass an automated accessibility scan", async ({
  page,
}) => {
  await page.goto("/login");
  await expectNoViolations(page);

  await signIn(page, "admin");
  await expect(page.getByText("Showing 1–10 of 36")).toBeVisible();
  await expect(page.getByRole("button", { name: "Omar Farouk" })).toBeVisible();
  await expectNoViolations(page);

  await page.goto("/requests/REQ-1011");
  await page.getByRole("button", { name: "Cancel request" }).click();
  await expectNoViolations(page);
});

test("the dashboard fits a phone screen", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await signIn(page, "viewer");
  await expect(page.getByText("Showing 1–10 of 36")).toBeVisible();

  const pageWidth = await page.evaluate(
    () => document.documentElement.scrollWidth,
  );
  expect(pageWidth).toBe(375);
});
