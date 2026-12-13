import { expect, test } from '@playwright/test';
import { HomePage } from '../pages/HomePage';
import { LoginPage } from '../pages/LoginPage';
import { ProductPage } from '../pages/ProductPage';
import { loginWithEnvCredentials } from './test-helpers';

async function getProductTitles(home: HomePage): Promise<string[]> {
  return (await home.productLinks.allInnerTexts()).map((title) => title.trim());
}

test.describe('Catalog navigation and product details', () => {
  test.beforeEach(async ({ page }) => {
    const home = new HomePage(page);
    const login = new LoginPage(page);
    await home.goto();
    await loginWithEnvCredentials(home, login);
  });

  test('loads the homepage with product cards', async ({ page }) => {
    const home = new HomePage(page);

    await test.step('Open the catalog', async () => {
      await home.goto();
      await expect(home.logo).toBeVisible();
      await expect(home.productCards).not.toHaveCount(0);
      await expect(home.productLinks).not.toHaveCount(0);
    });
  });

  for (const { category, expectedProduct } of [
    { category: 'Phones', expectedProduct: 'Samsung galaxy s6' },
    { category: 'Laptops', expectedProduct: 'Sony vaio i5' },
    { category: 'Monitors', expectedProduct: 'Apple monitor 24' },
  ] as const) {
    test(`filters the catalog to ${category}`, async ({ page }) => {
      const home = new HomePage(page);

      await test.step('Load the catalog and select a category', async () => {
        await home.goto();
        await home.selectCategory(category);
        await expect(home.productCards).not.toHaveCount(0);
        await expect(home.productLinks).not.toHaveCount(0);
        await expect(home.productLinks.filter({ hasText: expectedProduct })).toBeVisible();
      });
    });
  }

  test('moves between catalog pages with Next and Previous', async ({ page }) => {
    const home = new HomePage(page);
    let firstPageTitles: string[] = [];
    let secondPageTitles: string[] = [];

    await test.step('Capture the first catalog page and move forward', async () => {
      await home.goto();
      firstPageTitles = await getProductTitles(home);
      await expect(home.nextButton).toBeVisible();
      await Promise.all([
        page.waitForResponse((response) => response.url().includes('/pagination') && response.ok()),
        home.nextButton.click(),
      ]);
      await expect(home.productLinks).not.toHaveCount(0);
      secondPageTitles = await getProductTitles(home);
      await expect(secondPageTitles).not.toEqual(firstPageTitles);
    });

    await test.step('Return to the first catalog page', async () => {
      await Promise.all([
        page.waitForResponse((response) => response.url().includes('/pagination') && response.ok()),
        home.previousButton.click(),
      ]);
      await expect.poll(() => getProductTitles(home)).not.toEqual(secondPageTitles);
      await expect(home.productLinks.filter({ hasText: 'Nokia lumia 1520' })).toBeVisible();
    });
  });

  test('opens a product and shows matching details', async ({ page }) => {
    const home = new HomePage(page);
    const product = new ProductPage(page);

    await test.step('Open the first product from the catalog', async () => {
      await home.goto();
      const selectedTitle = await home.openProductByIndex(0);
      await expect(product.title).toBeVisible();
      await expect(product.title).toHaveText(selectedTitle);
    });

    await test.step('Verify price, description, and product image', async () => {
      await expect(product.price).toBeVisible();
      await expect(product.price).toContainText('$');
      await expect(product.description).toBeVisible();
      await expect(product.image).toBeVisible();
      await expect(product.image).toHaveAttribute('src', /.+/);
    });
  });
});
