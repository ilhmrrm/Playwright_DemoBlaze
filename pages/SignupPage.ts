import { Locator, Page } from '@playwright/test';

export class SignupPage {
  readonly page: Page;
  readonly modal: Locator;
  readonly username: Locator;
  readonly password: Locator;
  readonly signupButton: Locator;
  readonly closeButton: Locator;

  constructor(page: Page) {
    this.page = page;
    this.modal = page.locator('#signInModal');
    this.username = page.locator('#sign-username');
    this.password = page.locator('#sign-password');
    this.signupButton = page.locator('#signInModal button[onclick="register()"]');
    this.closeButton = page.locator('#signInModal button').filter({ hasText: 'Close' });
  }

  async openSignupModal(): Promise<void> {
    await this.page.locator('#signin2').click();
    await this.modal.waitFor({ state: 'visible' });
  }

  async register(username: string, password: string): Promise<string> {
    await this.username.fill(username);
    await this.password.fill(password);
    const dialogPromise = this.page.waitForEvent('dialog').then(async (dialog) => {
      const message = dialog.message();
      await dialog.accept();
      return message;
    });
    await this.signupButton.click();
    return await dialogPromise;
  }
}
