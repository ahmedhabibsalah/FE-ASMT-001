import { expect, type APIRequestContext, type Page } from "@playwright/test";

type Role = "admin" | "viewer";

function getCredentials(role: Role) {
  return { email: `${role}@example.com`, password: `${role}-test-123` };
}

export async function signIn(page: Page, role: Role) {
  const { email, password } = getCredentials(role);
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
  await expect(page.getByText("Live", { exact: true })).toBeVisible();
}

export async function signInToApi(api: APIRequestContext, role: Role) {
  const response = await api.post("/api/auth/login", {
    data: getCredentials(role),
  });
  expect(response.status()).toBe(200);
}
