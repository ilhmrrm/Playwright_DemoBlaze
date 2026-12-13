import { expect, test } from '@playwright/test';
import { CartPage } from '../pages/CartPage';
import { HomePage } from '../pages/HomePage';
import { LoginPage } from '../pages/LoginPage';
import { OrderDetails, OrderPage } from '../pages/OrderPage';
import { ProductPage } from '../pages/ProductPage';
import { clearCart, loginWithEnvCredentials } from './test-helpers';

test.use({ trace: 'off', screenshot: 'off' });


async function addFirstCategoryProduct(home: HomePage, product: ProductPage): Promise<number> {
  await home.openProductByIndex(0);
  await expect(product.title).toBeVisible();
  const amount = await product.getPriceAmount();
  await expect(await product.addToCartAndAcceptAlert()).toContain('Product added');
  return amount;
}

test.describe('Checkout flow', () => {
  test.beforeEach(async ({ page }) => {
    const home = new HomePage(page);
    const login = new LoginPage(page);
    const cart = new CartPage(page);
    await home.goto();
    await loginWithEnvCredentials(home, login);
    await clearCart(cart);
  });

  test('completes a purchase and verifies the confirmation', async ({ page }) => {
    const home = new HomePage(page);
    const login = new LoginPage(page);
    const product = new ProductPage(page);
    const cart = new CartPage(page);
    const order = new OrderPage(page);
    const expectedPrices: number[] = [];
    const details: OrderDetails = {
      name: `Playwright QA ${Date.now()}`,
      country: 'Canada',
      city: 'Toronto',
      creditCard: '4111111111111111',
      month: '12',
      year: '2030',
    };


    await test.step('Add two products from separate categories', async () => {
      await home.goto();
      await home.selectCategory('Phones');
      expectedPrices.push(await addFirstCategoryProduct(home, product));

      await home.goto();
      await home.selectCategory('Laptops');
      expectedPrices.push(await addFirstCategoryProduct(home, product));
    });

    const expectedTotal = expectedPrices.reduce((sum, amount) => sum + amount, 0);

    await test.step('Verify the cart total and open the order form', async () => {
      await cart.goto();
      await expect(cart.cartItems).toHaveCount(2);
      await expect.poll(() => cart.getCartTotal()).toBe(expectedTotal);
      await cart.openPlaceOrder();
      await expect(order.modal).toBeVisible();
    });

    await test.step('Submit the order and verify the purchase confirmation', async () => {
      await order.completePurchase(details);
      await expect(order.confirmationModal).toBeVisible();
      await expect(order.confirmationTitle).toHaveText('Thank you for your purchase!');
      await expect(order.confirmationDetails).toContainText(details.name);
      await expect(order.confirmationDetails).toContainText(`Amount: ${expectedTotal}`);
      await order.confirm();
      await expect(order.confirmationModal).toBeHidden();
    });
  });

  test('requires a name and credit card before purchase', async ({ page }) => {
    const home = new HomePage(page);
    const cart = new CartPage(page);
    const order = new OrderPage(page);

    await test.step('Open Place Order with the required fields empty', async () => {
      await home.goto();
      await cart.goto();
      await cart.openPlaceOrder();
      await expect(order.modal).toBeVisible();
    });

    await test.step('Verify the validation alert', async () => {
      await expect(await order.purchaseAndAcceptAlert()).toBe('Please fill out Name and Creditcard.');
      await expect(order.modal).toBeVisible();
    });
  });

  test('closes the order modal without submitting', async ({ page }) => {
    const home = new HomePage(page);
    const cart = new CartPage(page);
    const order = new OrderPage(page);

    await test.step('Open Place Order', async () => {
      await home.goto();
      await cart.goto();
      await cart.openPlaceOrder();
      await expect(order.modal).toBeVisible();
    });

    await test.step('Close the modal and verify it is dismissed', async () => {
      await order.close();
      await expect(order.modal).toBeHidden();
      await expect(order.confirmationModal).toBeHidden();
    });
  });
});
