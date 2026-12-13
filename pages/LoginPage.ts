import { Locator, Page } from '@playwright/test';

export class LoginPage {
  readonly page: Page;
  readonly modal: Locator;
  readonly username: Locator;
  readonly password: Locator;
  readonly loginButton: Locator;
  readonly closeButton: Locator;

  constructor(page: Page) {
    this.page = page;
    this.modal = page.locator('#logInModal');
    this.username = page.locator('#loginusername');
    this.password = page.locator('#loginpassword');
    this.loginButton = page.locator('#logInModal button[onclick="logIn()"]');
    this.closeButton = page.locator('#logInModal button').filter({ hasText: 'Close' });
  }

  async openLoginModal(): Promise<void> {
    await this.page.locator('#login2').click();
    await this.modal.waitFor({ state: 'visible' });
  }

  async login(username: string, password: string): Promise<void> {
    await this.username.fill(username);
    await this.password.fill(password);
    await Promise.all([
      this.page.waitForResponse((response) => response.url().includes('/login') && response.ok()),
      this.loginButton.click(),
    ]);
    await this.modal.waitFor({ state: 'hidden' });
  }

  async loginAndAcceptAlert(username: string, password: string): Promise<string> {
    await this.username.fill(username);
    await this.password.fill(password);
    const dialogPromise = this.page.waitForEvent('dialog').then(async (dialog) => {
      const message = dialog.message();
      await dialog.accept();
      return message;
    });
    await this.loginButton.click();
    return await dialogPromise;
  }
}
