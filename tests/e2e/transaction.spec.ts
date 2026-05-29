import { test, expect } from "@playwright/test";

test.describe("Transaction flow", () => {
  test("should successfully record a new expense and see wallet balance updated", async ({ page }) => {
    // 1. Login
    await page.goto("/api/auth/signin?callbackUrl=/dashboard");
    await page.fill('input[name="email"]', "test@example.com");
    await page.fill('input[name="password"]', "password123");
    await page.click('form[action*="credentials"] button');

    // Wait for the dashboard to load fully
    await page.waitForURL("**/dashboard", { timeout: 15000 });
    await expect(page.locator("h1")).toContainText("Financial Dashboard");

    // 2. Check if a wallet exists. If not, create a new one to be self-contained!
    const createWalletBtn = page.locator("#empty-create-wallet-btn");
    if (await createWalletBtn.isVisible()) {
      console.log("No default wallet found. Creating an E2E test wallet...");
      await createWalletBtn.click();
      await page.fill("#wallet-name-input", "E2E Test Wallet");
      await page.fill("#initial-balance-input", "1000000"); // 1,000,000 IDR initial balance
      await page.click("#wallet-submit-btn");
      
      // Wait for wallet creation to resolve and display balance
      await expect(page.locator("#primary-wallet-balance")).toBeVisible({ timeout: 10000 });
    }

    // 3. Read initial recorded balance
    await expect(page.locator("#primary-wallet-balance")).toBeVisible({ timeout: 10000 });
    const initialBalanceText = await page.locator("#primary-wallet-balance").innerText();
    
    // Extract numbers only (e.g., "Rp 1.000.000,00" -> 1000000)
    const parseCurrency = (text: string) => {
      const clean = text.replace(/[^0-9]/g, "");
      // If the string contains decimals (e.g. ,00 or .00) and we removed delimiters, 
      // let's ensure we parse the correct whole number. Since rupiah has no fractional subunit in normal display,
      // let's handle if it parses trailing zeros.
      // In xarela, formatCurrency formats with "Rp 1.000.000" or similar without cents, or with it.
      // Let's print out the text to see or parse it safely.
      return parseInt(clean, 10);
    };

    const initialBalance = parseCurrency(initialBalanceText);
    console.log(`Initial Balance parsed: ${initialBalance}`);

    // 4. Record new Expense transaction of 50000 IDR
    await page.click("#add-transaction-btn");
    
    // Fill the transaction form
    await page.selectOption("#tx-type-select", "EXPENSE");
    await page.fill("#tx-amount-input", "50000");
    await page.fill("#tx-desc-input", "E2E Test Expense Purchase");
    
    // Click submit
    await page.click("#tx-submit-btn");

    // 5. Verify the wallet balance has decreased by exactly 50,000 IDR
    const expectedBalance = initialBalance - 50000;
    
    // We will poll/wait until the balance displays the new expected amount
    await expect(async () => {
      const updatedBalanceText = await page.locator("#primary-wallet-balance").innerText();
      const updatedBalance = parseCurrency(updatedBalanceText);
      console.log(`Checking balance: ${updatedBalance} (Expected: ${expectedBalance})`);
      expect(updatedBalance).toBe(expectedBalance);
    }).toPass({ timeout: 15000 });

    // 6. Cleanup: Locate our test transaction inside the recent ledger and delete it to prevent database pollution
    const deleteBtn = page.locator('[data-testid="delete-tx-btn"]').first();
    await expect(deleteBtn).toBeVisible({ timeout: 10000 });
    await deleteBtn.click();

    // Verify the balance is restored to initial balance after deletion
    await expect(async () => {
      const restoredBalanceText = await page.locator("#primary-wallet-balance").innerText();
      const restoredBalance = parseCurrency(restoredBalanceText);
      console.log(`Restored balance check: ${restoredBalance} (Expected: ${initialBalance})`);
      expect(restoredBalance).toBe(initialBalance);
    }).toPass({ timeout: 15000 });
  });
});
