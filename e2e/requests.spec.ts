import { expect, test } from "@playwright/test";
import { signIn, signInToApi } from "./helpers";

// The simulator accepts the lowest pending ids first and always leaves four
// pending, so each test uses its own request from the end: REQ-1009 to REQ-1012.

test("an admin signs in, finds a request and cancels it", async ({ page }) => {
  await signIn(page, "admin");

  await page.getByLabel("Search").fill("REQ-1012");
  await expect(page.getByText("Showing 1–1 of 1")).toBeVisible();
  await page.getByRole("link", { name: "REQ-1012" }).click();

  await page.getByRole("button", { name: "Cancel request" }).click();
  await page.getByRole("button", { name: "Yes, cancel it" }).click();

  await expect(page.getByText("The request was cancelled.")).toBeVisible();
  await expect(page.getByText("Cancelled", { exact: true })).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Cancel request" }),
  ).toBeHidden();

  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL("/login");
  await page.goto("/requests/REQ-1012");
  await expect(page).toHaveURL("/login");
});

test("a viewer can't cancel, in the UI or through the API", async ({
  page,
}) => {
  await signIn(page, "viewer");
  await page.goto("/requests/REQ-1011");
  await expect(page.getByRole("heading", { name: "REQ-1011" })).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Cancel request" }),
  ).toBeHidden();

  // page.request sends the viewer's own session cookie.
  const response = await page.request.post("/api/requests/REQ-1011/cancel");
  expect(response.status()).toBe(403);
});

test("a failed cancellation can be retried", async ({ page }) => {
  await signIn(page, "admin");
  await page.goto("/requests/REQ-1010");
  await page.route("**/cancel", (route) => route.abort(), { times: 1 });

  await page.getByRole("button", { name: "Cancel request" }).click();
  const confirm = page.getByRole("button", { name: "Yes, cancel it" });
  await confirm.click();
  await expect(page.getByRole("dialog").getByRole("alert")).toContainText(
    "Could not reach the server",
  );

  await confirm.click();
  await expect(page.getByText("The request was cancelled.")).toBeVisible();
});

test("Back returns to the filtered list", async ({ page }) => {
  await signInToApi(page.request, "viewer");
  await page.goto("/?status=completed");
  await page.getByRole("link", { name: /^REQ-/ }).first().click();
  await expect(page.getByRole("heading", { name: /^REQ-/ })).toBeVisible();

  await page.goBack();

  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
  await expect(page.getByLabel("Status")).toHaveValue("completed");
});

test("an ended session sends the user to sign in", async ({ page }) => {
  await signIn(page, "viewer");
  await page.request.post("/api/auth/logout");

  await page.getByLabel("Status").selectOption("pending");

  await expect(page).toHaveURL("/login?reason=expired");
  await expect(page.getByText("Your session has expired")).toBeVisible();
});
