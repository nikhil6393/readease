import { expect, test } from "@playwright/test";

test("register user, create profile, and sign out", async ({ page }) => {
  const email = `readease-e2e-${Date.now()}@example.com`;
  const password = "e2e-password-12345";

  await page.goto("/");
  await page.locator('input[id="/v1/auth/register-email"]').fill(email);
  await page.locator('input[id="/v1/auth/register-password"]').fill(password);
  await page.getByRole("button", { name: "Create account" }).click();

  await expect(page.getByRole("heading", { name: "Reading profiles" })).toBeVisible();
  await page.getByLabel("Profile name").fill("E2E Study");
  await page.getByRole("button", { name: "Save profile" }).click();

  await expect(page.getByRole("cell", { name: "E2E Study" })).toBeVisible();
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page.getByRole("button", { name: "Sign in" })).toBeVisible();
});
