import { test, expect } from "@playwright/test";

test.describe("Authentication flow", () => {
  test("should successfully login with credentials and redirect to dashboard", async ({ page }) => {
    // Go to NextAuth default sign-in page with callbackUrl
    await page.goto("/api/auth/signin?callbackUrl=/dashboard");

    // Wait for the sign-in form to render
    await expect(page.locator('input[name="email"]')).toBeVisible();
    await expect(page.locator('input[name="password"]')).toBeVisible();

    // Fill credentials
    await page.fill('input[name="email"]', "test@example.com");
    await page.fill('input[name="password"]', "password123");

    // Click submit
    await page.click('form[action*="credentials"] button');

    // Expect to be redirected to the dashboard
    await page.waitForURL("**/dashboard", { timeout: 15000 });
    
    // Check that dashboard header exists
    await expect(page.locator("h1")).toContainText("Financial Dashboard");
  });
});
