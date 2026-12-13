import { Locator, Page } from '@playwright/test';

export class ProductPage {
  readonly page: Page;
  readonly title: Locator;
  readonly price: Locator;
  readonly description: Locator;
  readonly image: Locator;
  readonly addToCartButton: Locator;
  readonly homeLink: Locator;
  readonly cartLink: Locator;

  constructor(page: Page) {
    this.page = page;
    this.title = page.locator('h2.name');
    this.price = page.locator('h3.price-container');
    this.description = page.locator('#more-information p');
    this.image = page.locator('#imgp img');
    this.addToCartButton = page.getByRole('link', { name: 'Add to cart' });
    this.homeLink = page.locator('#nava');
    this.cartLink = page.locator('#cartur');
  }

  async addToCartAndAcceptAlert(): Promise<string> {
    await this.title.waitFor({ state: 'visible' });
    await this.addToCartButton.waitFor({ state: 'visible' });

    const dialogPromise = this.page.waitForEvent('dialog').then(async (dialog) => {
      const message = dialog.message();
      await dialog.accept();
      return message;
    });
    const addToCartResponse = this.page.waitForResponse(
      (response) => response.url().includes('/addtocart') && response.ok(),
    );

    await this.addToCartButton.click();
    const [message] = await Promise.all([dialogPromise, addToCartResponse]);
    return message;
  }

  async getPriceAmount(): Promise<number> {
    const text = await this.price.innerText();
    const amount = Number(text.match(/\$(\d+(?:\.\d{1,2})?)/)?.[1]);
    if (!Number.isFinite(amount)) {
      throw new Error(`Could not parse product price from: ${text}`);
    }
    return amount;
  }
}
