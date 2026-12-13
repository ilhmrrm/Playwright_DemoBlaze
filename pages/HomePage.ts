import { Locator, Page, Response } from '@playwright/test';

export class HomePage {
  readonly page: Page;
  readonly logo: Locator;
  readonly homeLink: Locator;
  readonly cartLink: Locator;
  readonly loginLink: Locator;
  readonly signupLink: Locator;
  readonly contactLink: Locator;
  readonly aboutUsLink: Locator;
  readonly phonesCategory: Locator;
  readonly laptopsCategory: Locator;
  readonly monitorsCategory: Locator;
  readonly productCards: Locator;
  readonly productLinks: Locator;
  readonly previousButton: Locator;
  readonly nextButton: Locator;
  readonly welcomeUser: Locator;
  readonly logoutLink: Locator;

  constructor(page: Page) {
    this.page = page;
    this.logo = page.locator('xpath=//a[@id="nava"]');
    this.homeLink = page.locator('xpath=//a[@id="nava"]');
    this.cartLink = page.locator('xpath=//a[@id="cartur"]');
    this.loginLink = page.locator('xpath=//a[@id="login2"]');
    this.signupLink = page.locator('xpath=//a[@id="signin2"]');
    this.contactLink = page.locator('xpath=//a[@data-target="#exampleModal"]');
    this.aboutUsLink = page.locator('xpath=//a[@data-target="#videoModal"]');
    this.phonesCategory = page.locator('xpath=//a[@onclick="byCat(\'phone\')"]');
    this.laptopsCategory = page.locator('xpath=//a[@onclick="byCat(\'notebook\')"]');
    this.monitorsCategory = page.locator('xpath=//a[@onclick="byCat(\'monitor\')"]');
    this.productCards = page.locator('xpath=//div[@id="tbodyid"]/div');
    this.productLinks = page.locator('#tbodyid .card-title a');
    this.previousButton = page.locator('xpath=//button[@id="prev2"]');
    this.nextButton = page.locator('xpath=//button[@id="next2"]');
    this.welcomeUser = page.locator('#nameofuser');
    this.logoutLink = page.locator('#logout2');
  }

  async goto(): Promise<void> {
    await Promise.all([
      this.page.waitForResponse((response) => response.url().includes('/entries') && response.ok()),
      this.page.goto('/'),
    ]);
  }

  async selectCategory(category: 'Phones' | 'Laptops' | 'Monitors'): Promise<Response> {
    const locator = {
      Phones: this.phonesCategory,
      Laptops: this.laptopsCategory,
      Monitors: this.monitorsCategory,
    }[category];

    const [response] = await Promise.all([
      this.page.waitForResponse((item) => item.url().includes('/bycat') && item.ok()),
      locator.click(),
    ]);
    return response;
  }

  async openProductByIndex(index: number): Promise<string> {
    const product = this.productLinks.nth(index);
    const title = (await product.innerText()).trim();
    const viewResponse = this.page.waitForResponse((response) => response.url().includes('/view') && response.ok());
    const detailVisible = this.page.locator('h2.name').waitFor({ state: 'visible' });
    await product.click();
    await Promise.race([viewResponse, detailVisible]);
    await this.page.locator('h2.name').waitFor({ state: 'visible' });
    return title;
  }
}
