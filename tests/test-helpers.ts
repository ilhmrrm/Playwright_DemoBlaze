import { expect } from '@playwright/test';
import { CartPage } from '../pages/CartPage';
import { HomePage } from '../pages/HomePage';
import { LoginPage } from '../pages/LoginPage';

export async function loginWithEnvCredentials(home: HomePage, login: LoginPage): Promise<void> {
  const username = process.env.USERNAME;
  const password = process.env.PASSWORD;

  if (!username || !password) {
    throw new Error('Set USERNAME and PASSWORD in .env or the test environment.');
  }

  await login.openLoginModal();
  await login.login(username, password);
  await expect(home.welcomeUser).toBeVisible();
}

export async function clearCart(cart: CartPage): Promise<void> {
  await cart.goto();
  let itemCount = await cart.cartItems.count();

  while (itemCount > 0) {
    await cart.deleteItemByIndex(0);
    itemCount -= 1;
    await expect(cart.cartItems).toHaveCount(itemCount);
  }
}
