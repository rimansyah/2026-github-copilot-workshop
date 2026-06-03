// @ts-check
const { test, expect } = require('@playwright/test');

function createUniqueVendorName() {
  return `E2E Vendor ${Date.now()}`;
}

test.describe('PO Module', () => {
  test('happy path: create draft PO and open detail page', async ({ page }) => {
    const vendorName = createUniqueVendorName();

    await page.goto('/purchase-orders/new');
    await expect(page.getByRole('heading', { name: 'Create Purchase Order' })).toBeVisible();

    // Fill PO header with stable label selectors.
    await page.getByLabel('Vendor').fill(vendorName);

    // Pick the first available approved PR line.
    const firstLine = page.locator('table tbody tr').first();
    await expect(firstLine).toBeVisible();
    await firstLine.locator('input[type="checkbox"]').check();

    // Set order qty using explicit test hook.
    await firstLine.getByTestId('order-qty').fill('1');

    await Promise.all([
      page.waitForURL(/\/purchase-orders\?created=PO-/),
      page.getByRole('button', { name: 'Save As Draft' }).click(),
    ]);

    // Redirect to list page with a clear success flash.
    const flash = page.locator('.success').first();
    await expect(flash).toBeVisible();
    await expect(flash).toContainText('Draft PO');

    const flashText = await flash.textContent();
    const match = flashText ? flashText.match(/PO-\d{4}-\d+/) : null;
    expect(match).not.toBeNull();
    const poNumber = match[0];

    // Ensure created PO is visible in the list and can be opened.
    const poLink = page.getByRole('link', { name: poNumber });
    await expect(poLink).toBeVisible();
    await poLink.click();

    await expect(page).toHaveURL(/\/purchase-orders\/.+/);
    await expect(page.getByRole('heading', { name: 'Detail Purchase Order' })).toBeVisible();
    await expect(page.locator('.status-badge')).toHaveText('DRAFT');
    await expect(page.locator('.form-group').filter({ hasText: 'Vendor' }).locator('input')).toHaveValue(vendorName);
  });

  test('negative path: block over-allocation with clear validation message', async ({ page }) => {
    await page.goto('/purchase-orders/new');
    await expect(page.getByRole('heading', { name: 'Create Purchase Order' })).toBeVisible();

    await page.getByLabel('Vendor').fill(createUniqueVendorName());

    const firstLine = page.locator('table tbody tr').first();
    await expect(firstLine).toBeVisible();
    await firstLine.locator('input[type="checkbox"]').check();

    // Read remaining qty from stable test hook and intentionally exceed it.
    const remainingText = (await firstLine.getByTestId('remaining-qty').textContent()) || '0';
    const remainingQty = Number(remainingText.trim());
    expect(remainingQty).toBeGreaterThan(0);

    const overQty = remainingQty + 1;
    await firstLine.getByTestId('order-qty').fill(String(overQty));

    await page.getByRole('button', { name: 'Save As Draft' }).click();

    // Should stay on create page and show business-rule validation message.
    await expect(page).toHaveURL('/purchase-orders/new');
    await expect(page.getByRole('alert')).toContainText(`order qty ${overQty} exceeds remaining ${remainingQty}`);
  });
});
