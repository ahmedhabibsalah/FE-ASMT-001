import { expect, test } from "@playwright/test";
import { signIn, signInToApi } from "./helpers";

test("provider markers move without a page refresh", async ({ page }) => {
  await signIn(page, "viewer");
  const marker = page.getByRole("button", { name: "Omar Farouk" });
  await expect(marker).toBeVisible();
  const before = await marker.getAttribute("style");

  await expect(marker).not.toHaveAttribute("style", before ?? "");
});

test("an offline provider is marked as out of date", async ({ page }) => {
  await signIn(page, "viewer");
  const offlineProvider = page
    .getByRole("listitem")
    .filter({ hasText: "Dina Sherif" });

  await expect(offlineProvider).toContainText("Offline");
  await expect(offlineProvider).toContainText("Location out of date");
});

test("changes missed while offline appear after reconnecting", async ({
  page,
  context,
  playwright,
  baseURL,
}) => {
  await signIn(page, "viewer");
  await page.goto("/requests/REQ-1009");
  await expect(page.getByText("Pending", { exact: true })).toBeVisible();
  await expect(page.getByText("Live", { exact: true })).toBeVisible();

  await context.setOffline(true);
  await expect(page.getByText("Reconnecting…")).toBeVisible();

  // Someone else cancels the request while this browser is offline.
  const otherUser = await playwright.request.newContext({ baseURL });
  await signInToApi(otherUser, "admin");
  const response = await otherUser.post("/api/requests/REQ-1009/cancel");
  expect(response.status()).toBe(200);
  await otherUser.dispose();
  await expect(page.getByText("Pending", { exact: true })).toBeVisible();

  await context.setOffline(false);
  await expect(page.getByText("Live", { exact: true })).toBeVisible();
  await expect(page.getByText("Cancelled", { exact: true })).toBeVisible();
});
