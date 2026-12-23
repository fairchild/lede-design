import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

// The AgentPlan and AgentQuestions demo on /blocks.
test.beforeEach(async ({ page }) => { await page.goto('/blocks'); });

const asks = (page: Page) => page.getByRole('region', { name: '2 questions before I book' });
const plan = (page: Page) => page.getByRole('region', { name: 'Plan for the offsite' });

test('AgentQuestions chooses nothing, and Send takes focus to the first question without an answer', async ({ page }) => {
  await expect(asks(page).locator(':checked')).toHaveCount(0);
  const send = asks(page).getByRole('button', { name: 'Send answers' });
  await send.click();
  await expect(asks(page).getByRole('radio', { name: 'Tuesday' })).toBeFocused();
  await expect(asks(page).getByRole('radiogroup')).toHaveAccessibleDescription('Answer this one.');
  await asks(page).getByRole('radio', { name: 'Tuesday' }).check();
  await send.click();
  await expect(asks(page).getByRole('checkbox', { name: 'A screen' })).toBeFocused();
  await expect(asks(page).getByRole('group', { name: 'What does the room need?' })).toHaveAccessibleDescription('Answer this one.');
});

test('AgentQuestions takes an answer of the person’s own, then shows what was asked and said', async ({ page }) => {
  await asks(page).getByRole('radio', { name: 'Something else' }).check();
  for (const need of ['A screen', 'Lunch']) await asks(page).getByRole('checkbox', { name: need }).check();
  const send = asks(page).getByRole('button', { name: 'Send answers' });
  await send.click();
  const own = asks(page).getByRole('textbox', { name: 'Your answer' });
  await expect(own).toBeFocused();
  await expect(own).toHaveAccessibleDescription('Answer this one.');
  await own.fill('  Wednesday ');
  await own.press('Enter');
  await expect(asks(page).getByRole('definition')).toHaveText(['Wednesday', 'A screen', 'Lunch']);
  await expect(asks(page).getByRole('heading')).toBeFocused();
  await expect(asks(page).getByRole('heading')).toHaveAccessibleDescription('Answered · Then I’ll show you the plan');
});

test('AgentPlan works out its status from its steps, names the current one and says its progress', async ({ page }) => {
  await asks(page).getByRole('radio', { name: 'Thursday' }).check();
  await asks(page).getByRole('checkbox', { name: 'Lunch' }).check();
  await asks(page).getByRole('button', { name: 'Send answers' }).click();
  const summary = plan(page).locator('.ld-agent-summary');
  const steps = plan(page).getByRole('listitem');
  await expect(summary).toHaveText('Needs you · 3 steps');
  await plan(page).getByRole('button', { name: 'Start' }).click();
  // Start gave way to Next step, so focus went to the title.
  await expect(plan(page).getByRole('heading')).toBeFocused();
  await expect(summary).toHaveText('Working · 0 of 3 done');
  await expect(steps.nth(0)).toHaveAttribute('aria-current', 'step');
  const next = plan(page).getByRole('button', { name: 'Next step' });
  await next.click();
  await expect(plan(page).getByRole('status')).toHaveText('Working, 1 of 3 done: Plan for the offsite');
  await expect(steps.nth(0)).toContainText('Done');
  await expect(steps.nth(1)).toContainText('Now');
  await next.click();
  await next.click();
  await expect(summary).toHaveText('Done · 3 of 3 done');
});
