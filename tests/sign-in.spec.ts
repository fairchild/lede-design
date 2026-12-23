import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

// SignInFlow in Daybook, at /app/sign-in: any password signs in but “wrong”, and the code is 246810.
test.beforeEach(async ({ page }) => { await page.goto('/app/sign-in'); });

const email = (page: Page) => page.getByRole('textbox', { name: 'Email' });
const password = (page: Page) => page.getByLabel('Password', { exact: true });
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });

test('SignInFlow names what’s missing, and its fields say what a password manager fills', async ({ page }) => {
  await expect(email(page)).toHaveAttribute('autocomplete', 'username');
  await expect(password(page)).toHaveAttribute('autocomplete', 'current-password');
  await button(page, 'Sign in').click();
  await expect(email(page)).toBeFocused();
  await expect(email(page)).toHaveAccessibleDescription(/complete email address/);
  await expect(password(page)).toHaveAccessibleDescription('Enter your password.');
  await email(page).fill('ada@example.com');
  await expect(email(page)).toHaveAccessibleDescription('');
  await button(page, 'Sign in').click();
  await expect(password(page)).toBeFocused();
});

test('SignInFlow shows why a password failed, keeps what was typed and then signs in', async ({ page }) => {
  await email(page).fill(' ada@example.com ');
  await password(page).fill('wrong');
  await page.getByRole('checkbox', { name: 'Show password' }).check();
  await expect(password(page)).toHaveAttribute('type', 'text');
  await password(page).press('Enter');
  await expect(button(page, 'Signing in…')).toHaveAttribute('aria-disabled', 'true');
  await expect(page.getByRole('alert')).toHaveText('That email and password don’t match.');
  await expect(password(page)).toHaveValue('wrong');
  await password(page).fill('right');
  await password(page).press('Enter');
  await expect(page).toHaveURL(/\/app$/);
});

test('SignInFlow signs in with an emailed code, and goes back to use another email', async ({ page }) => {
  await email(page).fill('ada@example.com');
  await button(page, 'Email me a code').click();
  const code = page.getByRole('textbox', { name: 'Code' });
  await expect(code).toBeFocused();
  await expect(code).toHaveAttribute('autocomplete', 'one-time-code');
  await expect(code).toHaveAccessibleDescription('We sent it to ada@example.com.');
  await button(page, 'Use another email').click();
  await expect(email(page)).toBeFocused();
  await expect(email(page)).toHaveValue('ada@example.com');
  await button(page, 'Email me a code').click();
  await code.fill('111111');
  await code.press('Enter');
  await expect(page.getByRole('alert')).toHaveText('That code isn’t right. Check the latest email.');
  await code.fill('246810');
  await code.press('Enter');
  await expect(page).toHaveURL(/\/app$/);
});
