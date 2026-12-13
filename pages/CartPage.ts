import { Locator, Page } from '@playwright/test';

export class CartPage {
  readonly page: Page;
  readonly cartItems: Locator;
  readonly deleteButtons: Locator;
  readonly total: Locator;
  readonly placeOrderButton: Locator;

  constructor(page: Page) {
    this.page = page;
    this.cartItems = page.locator('#tbodyid tr');
    this.deleteButtons = page.locator('#tbodyid tr a').filter({ hasText: 'Delete' });
    this.total = page.locator('#totalp');
    this.placeOrderButton = page.getByRole('button', { name: 'Place Order' });
  }

  async goto(): Promise<void> {
    const isLoggedIn = await this.page.evaluate(() => sessionStorage.getItem('user') !== null);
    if (isLoggedIn) {
      await Promise.all([
        this.page.waitForResponse((response) => response.url().includes('/viewcart') && response.ok()),
        this.page.goto('/cart.html'),
      ]);
      return;
    }
    await this.page.goto('/cart.html');
  }

  async getCartTotal(): Promise<number> {
    const text = (await this.total.innerText()).trim();
    return Number(text) || 0;
  }

  async getItemPrices(): Promise<number[]> {
    const rows = await this.cartItems.all();
    const prices: number[] = [];
    for (const row of rows) {
      const text = (await row.locator('td').nth(2).innerText()).trim();
      const price = Number(text.replace(/[^\d.]/g, ''));
      if (!Number.isFinite(price)) {
        throw new Error(`Could not parse cart item price from: ${text}`);
      }
      prices.push(price);
    }
    return prices;
  }

  async deleteItemByIndex(index: number): Promise<void> {
    const [response] = await Promise.all([
      this.page.waitForResponse((item) => item.url().includes('/deleteitem')),
      this.deleteButtons.nth(index).click(),
    ]);
    if (!response.ok()) {
      throw new Error(`Deleting cart item failed with HTTP ${response.status()}`);
    }
  }

  async openPlaceOrder(): Promise<void> {
    await this.placeOrderButton.click();
  }
}
