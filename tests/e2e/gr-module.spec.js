// @ts-check
const { test, expect } = require('@playwright/test');

test.describe('GR Module', () => {
  test('happy path: create draft GR and open detail page', async ({ page }) => {
    await page.goto('/goods-receipts/new');
    await expect(page.getByRole('heading', { name: 'Create Goods Receipt' })).toBeVisible();

    await page.locator('select').selectOption({ index: 1 });

    const firstLine = page.locator('table tbody tr').first();
    await expect(firstLine).toBeVisible();

    await firstLine.locator('input[type="checkbox"]').check();
    await firstLine.getByTestId('receive-qty').fill('1');

    await Promise.all([
      page.waitForURL(/\/goods-receipts\?created=GR-/),
      page.getByRole('button', { name: 'Save As Draft' }).click(),
    ]);

    const flash = page.locator('.success').first();
    await expect(flash).toBeVisible();
    await expect(flash).toContainText('Draft GR');

    const flashText = await flash.textContent();
    const match = flashText ? flashText.match(/GR-\d{4}-\d+/) : null;
    expect(match).not.toBeNull();
    const grNumber = match[0];

    const grLink = page.getByRole('link', { name: grNumber });
    await expect(grLink).toBeVisible();
    await grLink.click();

    await expect(page).toHaveURL(/\/goods-receipts\/.+/);
    await expect(page.getByRole('heading', { name: 'Detail Goods Receipt' })).toBeVisible();
    await expect(page.locator('.status-badge')).toHaveText('DRAFT');
  });

  test('negative path: block over-receipt with clear validation message', async ({ page }) => {
    await page.goto('/goods-receipts/new');
    await expect(page.getByRole('heading', { name: 'Create Goods Receipt' })).toBeVisible();

    await page.locator('select').selectOption({ index: 1 });

    const firstLine = page.locator('table tbody tr').first();
    await expect(firstLine).toBeVisible();
    await firstLine.locator('input[type="checkbox"]').check();

    const openText = (await firstLine.getByTestId('open-qty').textContent()) || '0';
    const openQty = Number(openText.trim());
    expect(openQty).toBeGreaterThan(0);

    const overQty = openQty + 1;
    await firstLine.getByTestId('receive-qty').fill(String(overQty));

    await page.getByRole('button', { name: 'Save As Draft' }).click();

    await expect(page).toHaveURL('/goods-receipts/new');
    await expect(page.getByRole('alert')).toContainText(
      `receive qty ${overQty} exceeds open qty ${openQty}`
    );
  });
});
