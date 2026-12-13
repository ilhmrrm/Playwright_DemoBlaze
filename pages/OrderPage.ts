import { Locator, Page } from '@playwright/test';

export interface OrderDetails {
  name: string;
  country: string;
  city: string;
  creditCard: string;
  month: string;
  year: string;
}

export class OrderPage {
  readonly page: Page;
  readonly modal: Locator;
  readonly name: Locator;
  readonly country: Locator;
  readonly city: Locator;
  readonly creditCard: Locator;
  readonly month: Locator;
  readonly year: Locator;
  readonly purchaseButton: Locator;
  readonly closeButton: Locator;
  readonly confirmationModal: Locator;
  readonly confirmationTitle: Locator;
  readonly confirmationDetails: Locator;
  readonly confirmOkButton: Locator;

  constructor(page: Page) {
    this.page = page;
    this.modal = page.locator('#orderModal');
    this.name = page.locator('#name');
    this.country = page.locator('#country');
    this.city = page.locator('#city');
    this.creditCard = page.locator('#card');
    this.month = page.locator('#month');
    this.year = page.locator('#year');
    this.purchaseButton = page.locator('#orderModal button').filter({ hasText: 'Purchase' });
    this.closeButton = page.locator('#orderModal button').filter({ hasText: 'Close' });
    this.confirmationModal = page.locator('.sweet-alert');
    this.confirmationTitle = page.locator('.sweet-alert h2');
    this.confirmationDetails = page.locator('.sweet-alert p.lead');
    this.confirmOkButton = page.locator('button.confirm');
  }

  async fill(details: OrderDetails): Promise<void> {
    await this.name.fill(details.name);
    await this.country.fill(details.country);
    await this.city.fill(details.city);
    await this.creditCard.fill(details.creditCard);
    await this.month.fill(details.month);
    await this.year.fill(details.year);
  }

  async completePurchase(details: OrderDetails): Promise<void> {
    await this.fill(details);
    await this.purchaseButton.click();
  }

  async purchaseAndAcceptAlert(): Promise<string> {
    const dialogPromise = this.page.waitForEvent('dialog').then(async (dialog) => {
      const message = dialog.message();
      await dialog.accept();
      return message;
    });
    await this.purchaseButton.click();
    return await dialogPromise;
  }

  async close(): Promise<void> {
    await this.closeButton.click();
  }

  async confirm(): Promise<void> {
    await this.confirmOkButton.click();
  }
}
