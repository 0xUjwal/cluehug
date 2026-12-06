import { test, expect } from '@playwright/test';

test('each clue keeps its own hint and skip settings in the shared gift', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Make someone smile' }).click();
  await page.getByLabel('Your message').fill('See you Saturday.');
  const next = page.getByRole('button', { name: 'Continue →', exact: true });
  await next.click();
  await page.getByRole('button', { name: 'How well do you know me?' }).click();
  await page.getByLabel('Accepted answer(s)').fill('rice');
  await page.getByLabel('Hint (optional)').fill('An old favourite');
  await page.getByLabel('Offer a hint').uncheck();
  await expect(page.getByLabel('Hint (optional)')).toBeHidden();
  await expect(page.getByLabel('Let them skip this clue')).toHaveValue('3');
  await page.getByRole('button', { name: 'Write a clue' }).click();
  const second = page.locator('article.question').nth(1);
  await second.getByLabel('Question', { exact: true }).fill('What day comes after Friday?');
  await second.getByLabel('Accepted answer(s)').fill('Saturday');
  await second.getByLabel('Hint (optional)').fill('The weekend begins.');
  await second.getByLabel('Let them skip this clue').selectOption('0');
  await next.click();
  await page.getByRole('button', { name: 'Create surprise link' }).click();
  await page.goto(await page.locator('#share-link').inputValue());await page.getByRole('button',{name:'Open the first clue',exact:true}).click();
  await expect(page.getByRole('button', { name: 'Need a little hint?' })).toHaveCount(0);
  const skip = page.getByRole('button', { name: 'Skip this clue' });
  const answer = page.getByRole('textbox', { name: 'Your answer' });
  for (let guess = 1; guess <= 3; guess++) {
    await expect(skip).toHaveCount(0);
    await answer.fill('pizza');
    await answer.press('Enter');
    await expect(page.locator('.answer-message')).toContainText('Not quite');
    await expect(answer).toHaveValue('');
  }
  await skip.click();
  await expect(page.getByRole('heading', { name: 'What day comes after Friday?' })).toBeFocused();
  await expect(skip).toHaveCount(0);
  await answer.fill('Saturday');
  await page.getByRole('button', { name: 'Need a little hint?' }).click();
  await expect(page.locator('#clue-hint')).toHaveText('The weekend begins.');
  await expect(answer).toHaveValue('Saturday');
  await answer.press('Enter');
  await expect(page.locator('.score')).toContainText('1 of 2');
  await expect(page.locator('.reveal-message')).toHaveText('See you Saturday.');
});
