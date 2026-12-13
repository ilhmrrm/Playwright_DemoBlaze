import { expect, test } from '@playwright/test';
import { CartPage } from '../pages/CartPage';
import { HomePage } from '../pages/HomePage';
import { LoginPage } from '../pages/LoginPage';
import { ProductPage } from '../pages/ProductPage';
import { clearCart, loginWithEnvCredentials } from './test-helpers';

test.use({ trace: 'off', screenshot: 'off' });


async function addProductFromCatalog(home: HomePage, product: ProductPage, index: number): Promise<number> {
  await home.openProductByIndex(index);
  await expect(product.title).toBeVisible();
  const amount = await product.getPriceAmount();
  await expect(await product.addToCartAndAcceptAlert()).toContain('Product added');
  return amount;
}

test.describe('Cart management and price calculation', () => {
  test.beforeEach(async ({ page }) => {
    const home = new HomePage(page);
    const login = new LoginPage(page);
    const cart = new CartPage(page);
    await home.goto();
    await loginWithEnvCredentials(home, login);
    await clearCart(cart);
    await home.goto();
  });

  test('adds one product and displays its exact total', async ({ page }) => {
    const home = new HomePage(page);
    const product = new ProductPage(page);
    const cart = new CartPage(page);

    await test.step('Add a product from the catalog', async () => {
      const expectedPrice = await addProductFromCatalog(home, product, 0);

      await test.step('Verify the cart row and total', async () => {
        await cart.goto();
        await expect(cart.cartItems).toHaveCount(1);
        await expect.poll(() => cart.getCartTotal()).toBe(expectedPrice);
        await expect.poll(() => cart.getItemPrices()).toEqual([expectedPrice]);
      });
    });
  });

  test('adds different products and sums their prices accurately', async ({ page }) => {
    const home = new HomePage(page);
    const product = new ProductPage(page);
    const cart = new CartPage(page);
    const expectedPrices: number[] = [];

    await test.step('Add two different products', async () => {
      expectedPrices.push(await addProductFromCatalog(home, product, 0));
      await home.goto();
      expectedPrices.push(await addProductFromCatalog(home, product, 1));
      expect(expectedPrices[0]).not.toBe(expectedPrices[1]);
    });

    await test.step('Compare cart rows and the displayed sum', async () => {
      await cart.goto();
      await expect(cart.cartItems).toHaveCount(2);
      await expect.poll(async () => (await cart.getItemPrices()).sort((a, b) => a - b)).toEqual(
        [...expectedPrices].sort((a, b) => a - b),
      );
      await expect.poll(() => cart.getCartTotal()).toBe(expectedPrices.reduce((sum, price) => sum + price, 0));
    });
  });

  test('deletes an item and recalculates the total', async ({ page }) => {
    const home = new HomePage(page);
    const product = new ProductPage(page);
    const cart = new CartPage(page);
    const expectedPrices: number[] = [];

    await test.step('Add two different products', async () => {
      expectedPrices.push(await addProductFromCatalog(home, product, 0));
      await home.goto();
      expectedPrices.push(await addProductFromCatalog(home, product, 1));
    });

    await test.step('Delete the first item and verify the remaining total', async () => {
      await cart.goto();
      await expect(cart.cartItems).toHaveCount(2);
      const initialPrices = await cart.getItemPrices();
      const expectedRemainingTotal = initialPrices[1];
      await cart.deleteItemByIndex(0);
      await expect(cart.cartItems).toHaveCount(1);
      await expect.poll(() => cart.getCartTotal()).toBe(expectedRemainingTotal);
      await expect.poll(() => cart.getItemPrices()).toEqual([expectedRemainingTotal]);
    });
  });
});
