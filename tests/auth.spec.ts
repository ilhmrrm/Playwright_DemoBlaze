import { expect, test } from '@playwright/test';
import { HomePage } from '../pages/HomePage';
import { LoginPage } from '../pages/LoginPage';
import { SignupPage } from '../pages/SignupPage';
import { loginWithEnvCredentials } from './test-helpers';

const password = 'QaPassword!2026';

function uniqueUsername(workerIndex: number): string {
  return `user_${Date.now()}_${workerIndex}`;
}

test.describe('Authentication flows', () => {
  test('register, login, and logout with a new account', async ({ page }, testInfo) => {
    const home = new HomePage(page);
    const signup = new SignupPage(page);
    const login = new LoginPage(page);
    const username = uniqueUsername(testInfo.workerIndex);

    await test.step('Register a unique account', async () => {
      await home.goto();
      await signup.openSignupModal();
      await expect(signup.modal).toBeVisible();
      await expect(await signup.register(username, password)).toBe('Sign up successful.');
      await expect(signup.modal).toBeHidden();
    });

    await test.step('Login and verify the welcome name', async () => {
      await login.openLoginModal();
      await login.login(username, password);
      await expect(home.welcomeUser).toHaveText(`Welcome ${username}`);
    });

    await test.step('Logout and verify the login link returns', async () => {
      await home.logoutLink.click();
      await expect(home.loginLink).toBeVisible();
      await expect(home.welcomeUser).toBeHidden();
    });
  });

  test('rejects a duplicate username', async ({ page }, testInfo) => {
    const home = new HomePage(page);
    const signup = new SignupPage(page);
    const username = uniqueUsername(testInfo.workerIndex);

    await test.step('Create the account used for the duplicate attempt', async () => {
      await home.goto();
      await signup.openSignupModal();
      await expect(await signup.register(username, password)).toBe('Sign up successful.');
      await expect(signup.modal).toBeHidden();
      await expect(page.locator('.modal-backdrop')).toHaveCount(0);
    });

    await test.step('Reject a second registration with that username', async () => {
      await signup.openSignupModal();
      await expect(await signup.register(username, password)).toBe('This user already exist.');
    });
  });

  test('requires a username and password during signup', async ({ page }) => {
    const home = new HomePage(page);
    const signup = new SignupPage(page);

    await test.step('Submit the signup form empty', async () => {
      await home.goto();
      await signup.openSignupModal();
      await expect(await signup.register('', '')).toBe('Please fill out Username and Password.');
    });
  });

  test('rejects a valid user with the wrong password', async ({ page }, testInfo) => {
    const home = new HomePage(page);
    const signup = new SignupPage(page);
    const login = new LoginPage(page);
    const username = uniqueUsername(testInfo.workerIndex);

    await test.step('Register a fresh user', async () => {
      await home.goto();
      await signup.openSignupModal();
      await expect(await signup.register(username, password)).toBe('Sign up successful.');
      await expect(signup.modal).toBeHidden();
    });

    await test.step('Attempt login with an incorrect password', async () => {
      await login.openLoginModal();
      await expect(await login.loginAndAcceptAlert(username, 'WrongPassword!')).toBe('Wrong password.');
    });
  });

  test('rejects login for a nonexistent user', async ({ page }, testInfo) => {
    const home = new HomePage(page);
    const login = new LoginPage(page);
    const username = uniqueUsername(testInfo.workerIndex);

    await test.step('Login first, then attempt a nonexistent account', async () => {
      await home.goto();
      await loginWithEnvCredentials(home, login);
      await home.logoutLink.click();
      await login.openLoginModal();
      await expect(await login.loginAndAcceptAlert(username, password)).toBe('User does not exist.');
    });
  });
});
